import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useIsFocused, useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  Calendar,
  ChevronRight,
  Clock,
  Dumbbell,
  Play,
  Plus,
  SlidersHorizontal,
  Trophy,
  Zap,
  type LucideIcon,
} from 'lucide-react-native'
import {
  estimateWorkoutDuration,
  labelFor,
  FITNESS_GOAL_OPTIONS,
  useBrowsableRoutines,
  usePlans,
  usePrograms,
  useProfile,
  useRegeneratePlan,
  useStartSession,
  useTodayWorkout,
  useUpdateProfile,
  sameEquipmentSelection,
  withAlpha,
} from '@fit-nation/shared'
import type {
  ProgramResource,
  WorkoutTemplateResource,
} from '@fit-nation/shared'

import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { isOnline } from '../../lib/connectivity'
import { firstNameOf } from '../../lib/firstName'
import { greeting, startHint } from '../../lib/firstWorkout'
import { clearFirstWorkout, useFirstWorkout } from '../../lib/firstWorkoutReminder'
import { isWorkoutCompleted } from '../../lib/programOverview'
import { startedSessionRoute } from '../../lib/startedSession'
import { showToast } from '../../lib/toast'
import { SCREEN, RADIUS } from '../../constants/layout'

import { Button, BUTTON, useButtonContentColor } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { SectionLabel } from '../../components/ui/SectionLabel'
import { GradientText } from '../../components/ui/GradientText'
import { PlanTypeSwitcher, type PlanType } from '../../components/ui/PlanTypeSwitcher'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { WorkoutCard } from '../../components/ui/WorkoutCard'
import { WorkoutTemplateSelector } from '../../components/ui/WorkoutTemplateSelector'
import { AdjustPlanSheet } from '../../components/ui/AdjustPlanSheet'
import type { AdjustPlanInput, PlanProfileSettings } from '../../components/ui/AdjustPlanSheet'
import { PlanGeneratingOverlay, type PlanBuildStage } from '../../components/ui/PlanGeneratingOverlay'

import type { AppStackParamList } from '../../navigation/types'

type Nav = NativeStackNavigationProp<AppStackParamList>

interface PlanCardActionProps {
  icon: LucideIcon
  label: string
  onPress: () => void
  disabled?: boolean
  /** Draw a hairline on the left, between this action and the previous one. */
  divider?: boolean
}

/** One action in the plan card's footer bar: an icon and a label, half the width each. */
function PlanCardAction({ icon: Icon, label, onPress, disabled, divider }: PlanCardActionProps) {
  const { colors } = useTheme()
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.6}
      accessibilityRole="button"
      style={{
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 14,
        borderLeftWidth: divider ? 1 : 0,
        borderLeftColor: colors.border,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Icon size={16} color={colors.textSecondary} />
      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary }}>{label}</Text>
    </TouchableOpacity>
  )
}

export function DashboardScreen() {
  const { colors } = useTheme()
  const primaryButtonContent = useButtonContentColor('primary')
  const { user } = useAuth()
  const firstName = firstNameOf(user?.name)
  const navigation = useNavigation<Nav>()
  const [activeTab, setActiveTab] = useState<PlanType>('programs')
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [buildStage, setBuildStage] = useState<PlanBuildStage>('building')
  const [buildFor, setBuildFor] = useState<PlanProfileSettings | null>(null)
  const [adjustPlanVisible, setAdjustPlanVisible] = useState(false)
  const [adjustPlanError, setAdjustPlanError] = useState<string | null>(null)

  const { data: todayWorkout } = useTodayWorkout()
  const hasNavigated = useRef(false)

  // Redirect to an active workout session on first load. This fires once
  // when the dashboard mounts (app open / sign-in) so we don't fight the
  // user when they intentionally navigate back to the dashboard.
  useEffect(() => {
    if (hasNavigated.current) return
    const session = todayWorkout?.session
    if (
      session?.id != null &&
      session.performed_at != null &&
      session.completed_at == null
    ) {
      hasNavigated.current = true
      navigation.navigate('WorkoutSession', { sessionId: String(session.id) })
    }
  }, [todayWorkout, navigation])

  const { data: programs = [], isLoading: isProgramsLoading } = usePrograms()
  const { data: plans = [], isLoading: isPlansLoading } = usePlans()
  const { data: browsableRoutines = [] } = useBrowsableRoutines()
  const { data: profileData } = useProfile()
  const regeneratePlan = useRegeneratePlan()
  const startSession = useStartSession()
  const updateProfile = useUpdateProfile()

  const profile = profileData?.profile ?? null
  const partnerName = user?.partner?.name || 'Fit Nation'
  const partnerLogo = user?.partner?.visual_identity?.logo || null

  // ─── Programs tab ───
  const activeProgram = useMemo(
    () => programs.find((p: ProgramResource) => p.is_active) || null,
    [programs],
  )
  const autoGeneratedProgram = useMemo(
    () =>
      programs.find((p: ProgramResource) => p.is_auto_generated && p.is_active) ||
      programs.find((p: ProgramResource) => p.is_auto_generated) ||
      null,
    [programs],
  )
  const displayWeekNumber = useMemo(
    () => activeProgram?.next_workout?.week_number ?? activeProgram?.current_active_week ?? 1,
    [activeProgram],
  )
  const activeWeekWorkouts = useMemo(() => {
    if (!activeProgram?.workout_templates) return []
    return activeProgram.workout_templates
      .filter((t: WorkoutTemplateResource) => t.week_number === displayWeekNumber)
      .sort(
        (a: WorkoutTemplateResource, b: WorkoutTemplateResource) =>
          a.order_index - b.order_index,
      )
  }, [activeProgram, displayWeekNumber])

  const defaultSelectedId = useMemo(() => {
    if (
      activeProgram?.next_workout &&
      activeWeekWorkouts.some(
        (w: WorkoutTemplateResource) => w.id === activeProgram.next_workout?.id,
      )
    ) {
      return activeProgram.next_workout.id
    }
    return activeWeekWorkouts.length > 0 ? activeWeekWorkouts[0].id : null
  }, [activeProgram, activeWeekWorkouts])

  useEffect(() => {
    if (defaultSelectedId !== null) setSelectedTemplateId(defaultSelectedId)
  }, [defaultSelectedId])

  // Someone who has not trained yet: the question onboarding ends with, for
  // whoever came in past it (through the paywall), then the link under Start.
  const isFocused = useIsFocused()
  const firstWorkout = useFirstWorkout(user?.id)
  const isFirstWorkoutUnasked = !!firstWorkout && !firstWorkout.asked
  useEffect(() => {
    if (isFocused && isFirstWorkoutUnasked) navigation.navigate('FirstWorkout')
  }, [isFocused, isFirstWorkoutUnasked, navigation])

  // Trained on another phone or the web: nothing left to ask or remind of here.
  const hasTrained = useMemo(() => activeProgram?.workout_templates?.some(isWorkoutCompleted) ?? false, [activeProgram])
  useEffect(() => {
    if (firstWorkout && hasTrained) void clearFirstWorkout()
  }, [firstWorkout, hasTrained])

  const effectiveSelectedId = selectedTemplateId ?? defaultSelectedId

  const selectedWorkout = useMemo(
    () =>
      activeWeekWorkouts.find(
        (w: WorkoutTemplateResource) => w.id === effectiveSelectedId,
      ) || null,
    [activeWeekWorkouts, effectiveSelectedId],
  )

  const isPlanComplete = useMemo(
    () =>
      !!activeProgram &&
      activeProgram.next_workout === null &&
      (activeProgram.progress_percentage ?? 0) > 0,
    [activeProgram],
  )

  const inactiveNonAutoPrograms = useMemo(
    () => programs.filter((p: ProgramResource) => !p.is_active && !p.is_auto_generated),
    [programs],
  )

  // ─── Custom Plans tab ───
  const activePlan = useMemo(() => plans.find((p) => p.is_active) || null, [plans])
  const activePlanWorkouts = useMemo(() => {
    if (!activePlan?.workout_templates) return []
    return [...activePlan.workout_templates]
      .sort((a, b) => {
        if (a.day_of_week === null && b.day_of_week === null) return 0
        if (a.day_of_week === null) return 1
        if (b.day_of_week === null) return -1
        return a.day_of_week - b.day_of_week
      })
      .map((template) => {
        const exercises = template.exercises || []
        const mins = estimateWorkoutDuration(exercises)
        return {
          ...template,
          durationLabel: mins > 0 ? `${mins} min` : 'N/A',
          exerciseCount: exercises.length,
        }
      })
  }, [activePlan])

  // ─── Handlers ───
  function openAdjustPlan() {
    if (isRegenerating || regeneratePlan.isPending) return
    setAdjustPlanError(null)
    setAdjustPlanVisible(true)
  }

  async function executeAdjustPlan({ profile: settings, plan }: AdjustPlanInput) {
    // Offline is worth saying at once: the request would otherwise sit in the
    // build screen until it timed out, which reads as a freeze.
    if (!(await isOnline())) {
      setAdjustPlanError('No internet connection. Reconnect and try again.')
      return
    }
    setIsRegenerating(true)
    setAdjustPlanError(null)
    // The checklist names the settings being applied, not the stored ones —
    // these are what the refreshed plan will be built from.
    setBuildFor(settings)
    setBuildStage('building')
    try {
      // The server builds the plan from the stored profile, not from the
      // regenerate request, so the settings (with the Equipment Selection) are saved first — and only
      // when they changed, so an unchanged profile costs no request. A member
      // whose split_focus is still null counts as changed the first time: the
      // PUT writes the Balanced they were already being built from.
      const { equipment_types, ...fiveSettings } = settings
      const settingsChanged =
        (Object.keys(fiveSettings) as Array<keyof typeof fiveSettings>).some(
          (key) => profile?.[key] !== fiveSettings[key],
        ) || !sameEquipmentSelection(profile?.equipment_types, equipment_types)
      if (settingsChanged) {
        await updateProfile.mutateAsync(settings)
      }
      await regeneratePlan.mutateAsync(plan)
      setAdjustPlanVisible(false)
      // A beat on the completed list, matching onboarding, so the last row is
      // seen ticking rather than the overlay vanishing mid-list.
      setBuildStage('done')
      await new Promise(resolve => setTimeout(resolve, 900))
    } catch (e) {
      console.error('Failed to refresh the plan', e)
      // Stays open with the choices intact; a toast would be hidden under the modal.
      setAdjustPlanError("Couldn't refresh the plan. Check your connection and try again.")
    } finally {
      setIsRegenerating(false)
    }
  }

  function handleCompletedDayClick(sessionId: number) {
    navigation.navigate('SessionDetail', { sessionId: String(sessionId) })
  }

  const handleStartSelectedWorkout = async () => {
    const templateId = effectiveSelectedId ?? activeProgram?.next_workout?.id
    if (!templateId) return
    try {
      const route = startedSessionRoute(await startSession.mutateAsync(templateId))
      if (route?.name === 'WorkoutPreview') navigation.navigate('WorkoutPreview', route.params)
      else if (route) navigation.navigate('WorkoutSession', route.params)
    } catch (e) {
      console.error('Failed to start workout', e)
      showToast("Couldn't start the workout. Check your connection and try again.", 'error')
    }
  }

  const handleEditWorkout = (templateId: number) => {
    navigation.navigate('ManageExercises', { templateId })
  }

  const handleStartBlankSession = async () => {
    try {
      const response = await startSession.mutateAsync(undefined)
      const session = (response as any).data?.session || (response as any).data
      if (session?.id) {
        navigation.navigate('WorkoutSession', { sessionId: String(session.id) })
      }
    } catch (e) {
      console.error('Failed to start blank session', e)
    }
  }

  const handleStartPlanWorkout = async (templateId: number) => {
    try {
      const response = await startSession.mutateAsync(templateId)
      const session = (response as any).data?.session || (response as any).data
      if (session?.id) {
        navigation.navigate('WorkoutSession', { sessionId: String(session.id) })
      }
    } catch (e) {
      console.error('Failed to start workout', e)
    }
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bgBase }}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom }}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Header ─── */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 24, paddingBottom: 24 }}>
          {partnerLogo ? (
            <Image
              source={{ uri: partnerLogo }}
              style={{ width: 56, height: 56, borderRadius: 14, backgroundColor: withAlpha(colors.textPrimary, 0.06) }}
              contentFit="contain"
              transition={200}
            />
          ) : (
            <LinearGradient
              colors={[colors.primary, colors.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ width: 56, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}
            >
              <Dumbbell color={colors.textButton} size={28} />
            </LinearGradient>
          )}
          <View style={{ flex: 1, minWidth: 0 }}>
            <GradientText style={{ fontSize: 26, fontWeight: '800' }} numberOfLines={1}>
              {partnerName}
            </GradientText>
            <Text style={{ fontSize: 14, marginTop: 2, color: colors.textSecondary }}>
              {greeting(firstName, !!firstWorkout)}
            </Text>
          </View>
        </View>

        {/* ─── Plan-type segment ─── */}
        <PlanTypeSwitcher activeType={activeTab} onTypeChange={setActiveTab} />

        {/* ═══ Programs Tab ═══ */}
        {activeTab === 'programs' && (
          <>
            {isProgramsLoading ? (
              <>
                <SkeletonBox height={50} style={{ marginBottom: 12 }} />
                <SkeletonBox height={200} />
              </>
            ) : !activeProgram ? (
              <Card>
                <Text
                  style={{
                    textAlign: 'center',
                    fontWeight: '600',
                    color: colors.textPrimary,
                    marginBottom: 16,
                  }}
                >
                  No active program
                </Text>
                {inactiveNonAutoPrograms.map((prog) => (
                  <TouchableOpacity
                    key={prog.id}
                    onPress={() =>
                      navigation.navigate('ProgramDetail', { programId: prog.id })
                    }
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                      borderRadius: 12,
                      marginBottom: 8,
                      backgroundColor: colors.bgElevated,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Text
                      style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }}
                    >
                      {prog.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>View →</Text>
                  </TouchableOpacity>
                ))}
                <Button
                  label="Generate Personalized Plan"
                  icon={<Zap size={BUTTON.md.icon} color={primaryButtonContent} />}
                  loading={isRegenerating || regeneratePlan.isPending}
                  onPress={openAdjustPlan}
                  style={{ marginTop: 8 }}
                />
              </Card>
            ) : isPlanComplete ? (
              <Card>
                <View style={{ alignItems: 'center', marginBottom: 16 }}>
                  <View
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 32,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: colors.bgElevated,
                    }}
                  >
                    <Trophy size={32} color={colors.primary} strokeWidth={1.75} />
                  </View>
                </View>
                <Text
                  style={{
                    fontSize: 20,
                    fontWeight: '700',
                    textAlign: 'center',
                    marginBottom: 8,
                    color: colors.textPrimary,
                  }}
                >
                  Plan complete!
                </Text>
                <Text
                  style={{
                    fontSize: 14,
                    textAlign: 'center',
                    marginBottom: 24,
                    color: colors.textSecondary,
                  }}
                >
                  You finished all {activeProgram.duration_weeks} weeks of{' '}
                  <Text style={{ fontWeight: '600', color: colors.textPrimary }}>
                    {activeProgram.name}
                  </Text>
                  .
                </Text>
                {activeProgram.is_auto_generated && (
                  <Button
                    label="Generate New Plan"
                    icon={<Zap size={BUTTON.md.icon} color={primaryButtonContent} />}
                    loading={isRegenerating}
                    onPress={openAdjustPlan}
                  />
                )}
              </Card>
            ) : (
              <>
                {/* Plan card: name and week, this week's days, and the two plan actions as a footer bar */}
                <Card variant="summary" style={{ marginBottom: 16, padding: 0, overflow: 'hidden' }}>
                  <View style={{ padding: 20, paddingBottom: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                      <SectionLabel style={{ flex: 1, marginBottom: 0, color: colors.primary }}>
                        {activeProgram.name || 'Your plan'}
                      </SectionLabel>
                      <SectionLabel style={{ marginBottom: 0 }}>
                        {`Week ${displayWeekNumber}/${activeProgram.duration_weeks ?? '?'}`}
                      </SectionLabel>
                    </View>
                    {activeWeekWorkouts.length > 0 && (
                      <WorkoutTemplateSelector
                        variant="card"
                        templates={activeWeekWorkouts}
                        selectedTemplateId={effectiveSelectedId}
                        onTemplateSelect={setSelectedTemplateId}
                        nextWorkout={activeProgram.next_workout ?? null}
                        onCompletedDayClick={handleCompletedDayClick}
                      />
                    )}
                  </View>
                  {(activeProgram.is_active || autoGeneratedProgram) && (
                    <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border }}>
                      {activeProgram.is_active && (
                        <PlanCardAction
                          icon={Calendar}
                          label="Overview"
                          onPress={() => navigation.navigate('ProgramDetail', { programId: activeProgram.id })}
                        />
                      )}
                      {autoGeneratedProgram && (
                        <PlanCardAction
                          icon={SlidersHorizontal}
                          label="Customize"
                          divider={!!activeProgram.is_active}
                          disabled={isRegenerating || regeneratePlan.isPending}
                          onPress={openAdjustPlan}
                        />
                      )}
                    </View>
                  )}
                </Card>

                {/* Workout card */}
                {selectedWorkout ? (
                  <WorkoutCard
                    template={selectedWorkout}
                    title={selectedWorkout.name || 'WORKOUT'}
                    showStartButton
                    startButtonText={effectiveSelectedId ? 'Start Workout' : 'No Workouts Available'}
                    startButtonDisabled={!effectiveSelectedId}
                    startButtonLoading={startSession.isPending}
                    onStartNextWorkout={handleStartSelectedWorkout}
                    startHint={startHint(firstWorkout, new Date())}
                    onStartHint={() => navigation.navigate('FirstWorkout')}
                    onExerciseClick={(name) =>
                      navigation.navigate('ExerciseDetail', { exerciseName: name })
                    }
                    onEditWorkout={handleEditWorkout}
                  />
                ) : (
                  <EmptyState variant="card" title="No workouts available for this week" />
                )}
              </>
            )}
          </>
        )}

        {/* ═══ Custom Plans Tab ═══ */}
        {activeTab === 'customPlans' && (
          <>
            {/* Generator card — matches the web's WorkoutGeneratorCard */}
            <View
              style={{
                borderRadius: 16,
                padding: 24,
                marginBottom: 32,
                overflow: 'hidden',
                position: 'relative',
                backgroundColor: colors.primary,
              }}
            >
              {/* Background decoration circle */}
              <View
                style={{
                  position: 'absolute',
                  top: -40,
                  right: -40,
                  width: 128,
                  height: 128,
                  borderRadius: 64,
                  backgroundColor: withAlpha(colors.textButton, 0.1),
                }}
              />

              {/* "Fit Nation Engine" label */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Zap size={16} color={colors.secondary} fill={colors.secondary} />
                <SectionLabel style={{ marginBottom: 0, color: colors.secondary }}>Fit Nation Engine</SectionLabel>
              </View>

              <Text
                style={{ fontSize: 20, fontWeight: '700', marginBottom: 8, color: colors.textButton }}
              >
                Not sure what to do?
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  marginBottom: 24,
                  lineHeight: 20,
                  opacity: 0.8,
                  color: colors.textButton,
                }}
              >
                Let Fit Nation build a workout around your recovery and goals.
              </Text>

              <Button
                variant="onBrandGhost"
                size="sm"
                label="Generate Smart Workout"
                iconRight={<ChevronRight size={BUTTON.sm.icon} color={colors.textButton} strokeWidth={2} />}
                onPress={() => navigation.navigate('GenerateWorkout')}
              />
            </View>

            {/* Recommended Routines */}
            {browsableRoutines.length > 0 && (
              <>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 16,
                    paddingHorizontal: 4,
                  }}
                >
                  <Text style={{ fontSize: 18, fontWeight: '700', color: colors.primary }}>
                    Recommended Workouts
                  </Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 12, paddingBottom: 8 }}
                >
                  {browsableRoutines.map((routine) => (
                    <TouchableOpacity
                      key={routine.id}
                      activeOpacity={0.85}
                      onPress={() =>
                        navigation.navigate('RoutineDetail', { routineId: routine.id })
                      }
                      style={{
                        width: 200,
                        borderRadius: 16,
                        overflow: 'hidden',
                        backgroundColor: colors.bgSurface,
                      }}
                    >
                      {/* Cover image area (h-28 equivalent = 112) */}
                      <View style={{ width: '100%', height: 112, overflow: 'hidden' }}>
                        {routine.cover_image ? (
                          <>
                            <Image
                              source={{ uri: routine.cover_image }}
                              style={{ width: '100%', height: '100%' }}
                              contentFit="cover"
                            />
                            <LinearGradient
                              colors={['transparent', withAlpha(colors.mediaBackdrop, 0.5)]}
                              style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
                            />
                          </>
                        ) : (
                          <LinearGradient
                            colors={[colors.bgElevated, colors.bgSurface]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
                          >
                            <Dumbbell size={40} color={colors.textMuted} />
                          </LinearGradient>
                        )}
                      </View>
                      {/* Info */}
                      <View style={{ padding: 12 }}>
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: 14,
                            fontWeight: '700',
                            marginBottom: 4,
                            color: colors.textPrimary,
                          }}
                        >
                          {routine.name}
                        </Text>
                        <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                          {routine.workout_templates?.length ?? 0}{' '}
                          {(routine.workout_templates?.length ?? 0) === 1 ? 'workout' : 'workouts'}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <View style={{ marginBottom: 32 }} />
              </>
            )}

            {/* Active Plan Workouts Section */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
                paddingHorizontal: 4,
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.primary }}>
                {activePlan ? activePlan.name : 'My Custom Plans'}
              </Text>
              {activePlan && (
                <TouchableOpacity onPress={() => navigation.navigate('Tabs', { screen: 'Plans' })}>
                  <Text style={{ fontSize: 14, color: colors.textSecondary }}>See all</Text>
                </TouchableOpacity>
              )}
            </View>

            {isPlansLoading ? (
              <SkeletonBox height={100} style={{ marginBottom: 16 }} />
            ) : activePlan && activePlanWorkouts.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 16, paddingBottom: 8 }}
              >
                {activePlanWorkouts.map((workout) => (
                  <View
                    key={workout.id}
                    style={{
                      width: 180,
                      borderRadius: 16,
                      padding: 20,
                      backgroundColor: colors.bgSurface,
                      flexDirection: 'column',
                    }}
                  >
                    {/* Icon circle */}
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 16,
                        backgroundColor: withAlpha(colors.primary, 0.102),
                      }}
                    >
                      <Dumbbell size={18} color={colors.primary} />
                    </View>

                    <TouchableOpacity
                      onPress={() => navigation.navigate('EditWorkout', { templateId: workout.id })}
                    >
                      <Text
                        numberOfLines={2}
                        style={{
                          fontSize: 18,
                          fontWeight: '700',
                          marginBottom: 12,
                          color: colors.primary,
                        }}
                      >
                        {workout.name}
                      </Text>
                    </TouchableOpacity>

                    {/* Stats row */}
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        marginTop: 'auto' as any,
                        marginBottom: 12,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Clock size={12} color={colors.textSecondary} />
                        <Text style={{ fontSize: 12, fontWeight: '500', color: colors.textSecondary }}>
                          {workout.durationLabel}
                        </Text>
                      </View>
                      <View
                        style={{
                          width: 4,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: colors.borderSubtle,
                        }}
                      />
                      <Text style={{ fontSize: 12, fontWeight: '500', color: colors.textSecondary }}>
                        {workout.exerciseCount} Ex
                      </Text>
                    </View>

                    <Button
                      label="Start"
                      size="sm"
                      disabled={startSession.isPending}
                      onPress={() => handleStartPlanWorkout(workout.id)}
                    />
                  </View>
                ))}
              </ScrollView>
            ) : (
              <View style={{ paddingHorizontal: 4 }}>
                <TouchableOpacity
                  onPress={() => navigation.navigate('CreatePlan')}
                  style={{
                    width: 160,
                    borderRadius: 16,
                    padding: 20,
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: 140,
                    backgroundColor: colors.bgSurface,
                    borderWidth: 2,
                    borderStyle: 'dashed',
                    borderColor: colors.borderSubtle,
                  }}
                >
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: RADIUS.pill,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 12,
                      backgroundColor: colors.borderSubtle,
                    }}
                  >
                    <Plus size={24} color={colors.textSecondary} />
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '500', color: colors.textSecondary }}>
                    Create New
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={{ marginBottom: 32 }} />

            {/* Quick Start Card — matches web QuickStartCard */}
            <View
              style={{
                borderRadius: 16,
                padding: 24,
                marginBottom: 16,
                overflow: 'hidden',
                backgroundColor: colors.bgSurface,
                borderWidth: 1,
                borderColor: colors.borderSubtle,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 8,
                }}
              >
                <View>
                  <Text style={{ fontSize: 20, fontWeight: '700', color: colors.primary }}>
                    Quick Start
                  </Text>
                  <Text style={{ fontSize: 14, marginTop: 4, color: colors.textSecondary }}>
                    Start a blank session without a plan
                  </Text>
                </View>
              </View>

              <Button
                label="Start Blank Session"
                icon={<Play size={BUTTON.md.icon} color={primaryButtonContent} fill={primaryButtonContent} />}
                loading={startSession.isPending}
                onPress={handleStartBlankSession}
                style={{ marginTop: 24 }}
              />
            </View>
          </>
        )}
      </ScrollView>

      <AdjustPlanSheet
        visible={adjustPlanVisible}
        onClose={() => setAdjustPlanVisible(false)}
        onConfirm={executeAdjustPlan}
        profile={profile}
        program={autoGeneratedProgram ?? activeProgram}
        isLoading={isRegenerating || regeneratePlan.isPending}
        error={adjustPlanError}
      />

      <PlanGeneratingOverlay
        visible={isRegenerating || regeneratePlan.isPending}
        stage={buildStage}
        title="Refreshing your plan"
        subtitle={`A few seconds. Hang tight${firstName ? `, ${firstName}` : ''}.`}
        goalLabel={labelFor(FITNESS_GOAL_OPTIONS, buildFor?.fitness_goal ?? profile?.fitness_goal)}
        daysPerWeek={buildFor?.training_days_per_week ?? profile?.training_days_per_week ?? 0}
      />
    </SafeAreaView>
  )
}
