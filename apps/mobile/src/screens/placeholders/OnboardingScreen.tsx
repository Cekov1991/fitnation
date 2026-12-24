import { useReducer, useState, useEffect, useRef } from 'react'
import { View, Text, ScrollView, KeyboardAvoidingView, Animated, StyleSheet } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useMutation } from '@tanstack/react-query'
import { profileApi, onboardingApi, plansApi, submitOnboarding, withAlpha, DEFAULT_SPLIT_FOCUS, FITNESS_GOAL_OPTIONS, defaultUnitSystem, labelFor } from '@fit-nation/shared'
import type { UpdateProfileInput, UserResource } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { onboardingReducer, FIRST_STEP } from '../Onboarding/onboardingReducer'
import { asksHeardFrom, onboardingSteps } from '../Onboarding/onboardingSteps'
import { signupTrialOffer } from '../Onboarding/signupTrialCopy'
import { PlanBuildingContent, PLAN_BUILD_BG } from '../../components/ui/PlanGeneratingOverlay'
import { Button } from '../../components/ui/Button'
import { ErrorState } from '../../components/ui/ErrorState'
import {
  AboutSection,
  GoalSection,
  HeardFromSection,
  TrainingSection,
  PROFILE_SECTIONS,
  isSectionComplete,
  validateSection,
} from '../../components/profile'
import type { SectionErrors } from '../../components/profile'
import { SCREEN } from '../../constants/layout'
import { isOnline } from '../../lib/connectivity'
import { firstNameOf } from '../../lib/firstName'
import { beginFirstWorkout } from '../../lib/firstWorkoutReminder'
import { currentTimezone } from '../../lib/notifications'
import type { AppScreenProps } from '../../navigation/types'
import { hasBackendAppAccess, onboardingExit } from '../../navigation/gate'

type Phase = 'saving-profile' | 'generating-plan' | 'done' | 'error'

export function OnboardingScreen({ navigation }: AppScreenProps<'Onboarding'>) {
  const { colors } = useTheme()
  const { user, refreshUser } = useAuth()
  const insets = useSafeAreaInsets()
  // Read once, before the finish grants the Signup Trial and the refreshed
  // user stops qualifying for it mid-build.
  const [signupTrialPromise] = useState(() => signupTrialOffer(user))
  // Read once for the same reason: a returning user regenerating a plan has no
  // first workout ahead.
  const [isFirstTime] = useState(() => !user?.onboarding_completed_at)
  // Email sign-up asks for no name, and Google or Apple may not pass one on.
  const [asksFirstName] = useState(() => firstNameOf(user?.name) === null)
  // The last step builds the plan; the ones before it are questions.
  const [steps] = useState(() => onboardingSteps(asksHeardFrom(user)))

  // Pre-fill from existing profile so re-entrant users see their saved data
  const [state, dispatch] = useReducer(onboardingReducer, {
    currentStep: FIRST_STEP,
    fitness_goal: user?.profile?.fitness_goal ?? undefined,
    age: user?.profile?.age ?? undefined,
    gender: user?.profile?.gender ?? undefined,
    height: user?.profile?.height ?? undefined,
    // No rounding: imperial body weight arrives at the nearest 0.5 lb.
    weight: user?.profile?.weight ?? undefined,
    unit_system: user?.profile?.unit_system ?? defaultUnitSystem(currentTimezone()),
    training_experience: user?.profile?.training_experience ?? undefined,
    training_days_per_week: user?.profile?.training_days_per_week ?? undefined,
    // Preselected so the new question never blocks Continue: a member who
    // skips past it is saved as Balanced, which is what a null already means.
    split_focus: user?.profile?.split_focus ?? DEFAULT_SPLIT_FOCUS,
    workout_duration_minutes: user?.profile?.workout_duration_minutes ?? undefined,
  })
  const [phase, setPhase] = useState<Phase>('saving-profile')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const fadeAnim = useRef(new Animated.Value(1)).current

  const step = state.currentStep
  const current = steps[step - 1]
  const isBuilding = current === 'build'
  const isLastQuestion = steps[step] === 'build'
  // The shared profile sections; the wizard only adds the chrome.
  const section = current === 'build' || current === 'heard_from' ? null : current

  useEffect(() => {
    fadeAnim.setValue(0)
    Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start()
  }, [step])

  // The profile save and the finish are one named action (0026): a retry after
  // a failed finish re-runs only the finish, not the profile PUT.
  const profileSavedRef = useRef(false)
  const submitMutation = useMutation({
    mutationFn: async () => {
      setErrorMsg(null)
      // Offline is worth saying at once rather than after a request that would
      // sit on the build screen until it timed out.
      if (!(await isOnline())) {
        throw new Error('No internet connection. Reconnect and try again.')
      }
      // An empty name is no answer: left out, so the server keeps what it has.
      const { currentStep: _, name, ...answers } = state
      const profileData = { ...answers, name: name?.trim() || undefined }
      const outcome = await submitOnboarding(
        {
          saveProfile: profile => profileApi.updateProfile(profile),
          // First-time users complete onboarding (one-shot); returning users regenerate
          finish: () => (user?.onboarding_completed_at ? plansApi.regeneratePlan() : onboardingApi.completeOnboarding()),
          onStep: s => setPhase(s === 'profile' ? 'saving-profile' : 'generating-plan'),
        },
        { profile: profileData, profileSaved: profileSavedRef.current }
      )
      if (!outcome.ok) {
        profileSavedRef.current = outcome.failed === 'finish'
        throw outcome.error instanceof Error ? outcome.error : new Error('Something went wrong. Please try again.')
      }
      profileSavedRef.current = false
    },
    onSuccess: () => setPhase('done'),
    onError: (err: Error) => {
      setErrorMsg(err.message || 'Something went wrong. Please try again.')
      setPhase('error')
    },
  })

  // Auto-start submission when reaching the build step
  useEffect(() => {
    if (isBuilding) submitMutation.mutate()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBuilding])

  // Range errors for the current question, shown under the field. Checked when
  // the person taps Continue, in the unit they are typing in — the same rule the
  // profile pages apply on Save, so a value onboarding accepts stays editable.
  const [errors, setErrors] = useState<SectionErrors>({})

  function next() {
    if (section) {
      const nextErrors = validateSection(section, state, state.unit_system ?? 'metric')
      setErrors(nextErrors)
      if (Object.keys(nextErrors).length > 0) return
    }
    dispatch({ type: 'NEXT' })
  }
  function back() {
    setErrors({})
    dispatch({ type: 'BACK' })
  }
  function set(payload: Partial<UpdateProfileInput>) {
    dispatch({ type: 'SET', payload })
    // A field being retyped drops its error until the next Continue.
    setErrors((prev) => {
      const next = { ...prev }
      for (const key of Object.keys(payload) as Array<keyof UpdateProfileInput>) delete next[key]
      return next
    })
  }

  function canProceed() {
    return section ? isSectionComplete(section, state) : true
  }

  // Where the wizard hands over: the first-workout question and then Tabs with
  // app access, the Paywall without. Decided on the fresh user (finding #5:
  // this used to be a bare 'Tabs').
  async function leaveOnboarding() {
    let fresh: UserResource | null = null
    try { fresh = await refreshUser() } catch { /* proceed on what we have */ }
    if (user && isFirstTime) await beginFirstWorkout(user.id)
    navigation.replace(onboardingExit(hasBackendAppAccess(fresh ?? user), isFirstTime))
  }

  // A failed build must not be a dead end: stepping back re-opens the last
  // question. The profile is re-sent on the next attempt (rather than skipped
  // as a retry would) because the answers may have changed in between.
  function backToQuestions() {
    profileSavedRef.current = false
    setErrorMsg(null)
    setPhase('saving-profile')
    back()
    // Where they heard about us cannot be what failed: go to the answers that can.
    if (steps.includes('heard_from')) back()
  }

  if (isBuilding) {
    return (
      <BuildStep
        colors={colors}
        phase={phase}
        errorMsg={errorMsg}
        firstName={firstNameOf(state.name) ?? firstNameOf(user?.name)}
        goalLabel={labelFor(FITNESS_GOAL_OPTIONS, state.fitness_goal)}
        days={state.training_days_per_week ?? 0}
        signupTrialPromise={signupTrialPromise}
        onRetry={() => submitMutation.mutate()}
        onBack={backToQuestions}
        onFinished={leaveOnboarding}
      />
    )
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.bgBase }]}>

      {/* Back arrow + one segment per question */}
      <View style={styles.header}>
        {step > FIRST_STEP ? (
          <Button label="Back" variant="ghost" size="sm" onPress={back} style={styles.backButton} />
        ) : null}
        <View style={styles.segments}>
          {Array.from({ length: steps.length - 1 }, (_, i) => (
            <View
              key={i}
              style={[
                styles.segment,
                { backgroundColor: i < step ? colors.primary : withAlpha(colors.textMuted, 0.25) },
              ]}
            />
          ))}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View style={{ opacity: fadeAnim }}>
          {section && (
            <>
              <Text style={[styles.headline, { color: colors.textPrimary }]}>{PROFILE_SECTIONS[section].question}</Text>
              <Text style={[styles.subhead, { color: colors.textSecondary }]}>
                {isLastQuestion ? 'Last step — then we build your plan.' : PROFILE_SECTIONS[section].hint}
              </Text>
            </>
          )}
          {section === 'goal' && <GoalSection value={state.fitness_goal} onChange={v => set({ fitness_goal: v })} />}
          {section === 'about' && <AboutSection draft={state} onChange={set} errors={errors} asksFirstName={asksFirstName} />}
          {section === 'training' && <TrainingSection draft={state} onChange={set} />}
          {current === 'heard_from' && (
            <>
              <Text style={[styles.headline, { color: colors.textPrimary }]}>Where did you hear about us?</Text>
              <Text style={[styles.subhead, { color: colors.textSecondary }]}>One tap, then we build your plan.</Text>
              <HeardFromSection
                value={state.heard_from}
                onChange={(heard_from) => {
                  set({ heard_from })
                  next()
                }}
              />
            </>
          )}
        </Animated.View>
      </ScrollView>

      {/* The button stays above the keyboard: the number pad has no key that continues. */}
      <KeyboardAvoidingView behavior="padding">
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          {current === 'heard_from' ? (
            <Button label="Skip" variant="ghost" onPress={next} />
          ) : (
            <Button label={isLastQuestion ? 'Build My Plan' : 'Continue'} disabled={!canProceed()} onPress={next} />
          )}
        </View>
      </KeyboardAvoidingView>

    </SafeAreaView>
  )
}

// ─── Last step: building your plan ──────────────────────────────────────────────

function BuildStep({ colors, phase, errorMsg, firstName, goalLabel, days, signupTrialPromise, onRetry, onBack, onFinished }: {
  colors: ReturnType<typeof useTheme>['colors']
  phase: Phase
  errorMsg: string | null
  firstName: string | null
  goalLabel: string
  days: number
  /** "7 days free" when the finish starts a Signup Trial, else null. */
  signupTrialPromise: string | null
  onRetry: () => void
  onBack: () => void
  onFinished: () => void
}) {
  // A beat on the completed list, so the last tick is seen before we leave.
  useEffect(() => {
    if (phase !== 'done') return
    const t = setTimeout(onFinished, 900)
    return () => clearTimeout(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // A failed build is the app's one error state, on the themed background:
  // <ErrorState> paints its text in textPrimary, which the navy build scene
  // cannot carry in the light theme.
  if (phase === 'error') {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={[styles.buildScreen, { backgroundColor: colors.bgBase }]}>
        <ErrorState message={errorMsg ?? 'Something went wrong. Please try again.'} onRetry={onRetry} />
        <View style={styles.footer}>
          <Button label="Back to Questions" variant="ghost" onPress={onBack} />
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.buildScreen, { backgroundColor: PLAN_BUILD_BG }]}>
      <PlanBuildingContent
        stage={phase === 'saving-profile' ? 'preparing' : phase === 'done' ? 'done' : 'building'}
        title="Building your plan"
        subtitle={[
          `A few seconds. Hang tight${firstName ? `, ${firstName}` : ''}.`,
          signupTrialPromise && `Then enjoy ${signupTrialPromise}.`,
        ].filter(Boolean).join(' ')}
        goalLabel={goalLabel}
        daysPerWeek={days}
      />

    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: SCREEN.paddingX, paddingTop: 12, paddingBottom: 20 },
  backButton: { alignSelf: 'center' },
  segments: { flex: 1, flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 3, borderRadius: 999 },

  scroll: { flex: 1 },
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: 16 },
  headline: { fontSize: 28, fontWeight: '800', lineHeight: 34 },
  subhead: { fontSize: 15, marginTop: 8, marginBottom: 24, lineHeight: 21 },

  footer: { paddingHorizontal: SCREEN.paddingX, paddingTop: 8 },

  buildScreen: { flex: 1 },
})
