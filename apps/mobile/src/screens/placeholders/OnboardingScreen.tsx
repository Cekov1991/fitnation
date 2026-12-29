import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNetInfo } from '@react-native-community/netinfo'
import {
  defaultUnitSystem,
  failureOf,
  onboardingApi,
  profileApi,
  queryKeys,
  submitOnboarding,
} from '@fit-nation/shared'
import { useStartWorkout } from '../../hooks/useStartWorkout'
import { ClimbScene } from '../../components/start/ClimbScene'
import { PlanReady } from '../../components/start/PlanReady'
import { StartChat } from '../../components/start/StartChat'
import { StartScene } from '../../components/start/StartScene'
import { Button } from '../../components/ui/Button'
import { ErrorState } from '../../components/ui/ErrorState'
import { SCREEN } from '../../constants/layout'
import { useAuth } from '../../context/AuthContext'
import { isOnline } from '../../lib/connectivity'
import { currentTimezone } from '../../lib/notifications'
import { useStartAnswers } from '../../lib/startAnswersStore'
import { startedSessionRoute } from '../../lib/startedSession'
import { showToast } from '../../lib/toast'
import { gateRoute, hasBackendAppAccess } from '../../navigation/gate'
import type { AppScreenProps } from '../../navigation/types'
import { planPage, type PlanPage } from '../Onboarding/planPage'
import { hasPlanAnswers, mergeAnswers, profilePayload, type StartAnswers } from '../Onboarding/startAnswers'
import { signupTrialOffer } from '../Onboarding/signupTrialCopy'

/** Past this, silence reads as a freeze. */
const SLOW_AFTER_MS = 10_000

/**
 * The second half of the start, with an account: the plan is made from the
 * answers the chat left on this phone (or the account already has) while a
 * weight climbs, and then shown. Without the answers the chat comes first.
 */
export function OnboardingScreen(props: AppScreenProps<'Onboarding'>) {
  const onPhone = useStartAnswers()
  // One read from the phone: better the empty room for a moment than questions that were answered.
  if (onPhone === undefined) return <StartScene>{null}</StartScene>
  return <Onboarding {...props} onPhone={onPhone} />
}

type Phase = 'chat' | 'build' | 'ready'

function Onboarding({ navigation, onPhone }: AppScreenProps<'Onboarding'> & { onPhone: StartAnswers | null }) {
  const { user, refreshUser } = useAuth()
  const queryClient = useQueryClient()
  const startSession = useStartWorkout()

  // Both read once: the finish drops the answers from the phone, and grants the
  // Signup Trial this user then no longer qualifies for.
  const [answers, setAnswers] = useState(() => mergeAnswers(user?.profile, onPhone, defaultUnitSystem(currentTimezone())))
  const [freeDays] = useState(() => signupTrialOffer(user))
  const [asksHeardFrom] = useState(() => user?.heard_from === null)

  const [phase, setPhase] = useState<Phase>(() => (hasPlanAnswers(answers) ? 'build' : 'chat'))
  const [hasClimbed, setHasClimbed] = useState(false)
  // Failed once and went back to the questions: open at the last one, not at the first.
  const [isBack, setIsBack] = useState(false)

  // The profile save and the finish are one named action (0026): a retry after
  // a failed finish re-runs only the finish, not the profile PUT.
  const profileSaved = useRef(false)
  const build = useMutation({
    // The error has the whole screen; no toast on top of it.
    meta: { silent: true },
    mutationFn: async (from: StartAnswers) => {
      // Offline is worth saying at once rather than after a request that would
      // sit on the build screen until it timed out.
      if (!(await isOnline())) throw new Error('No internet connection. Reconnect and try again.')
      let plan: PlanPage | null = null
      const outcome = await submitOnboarding(
        {
          saveProfile: (profile) => profileApi.updateProfile(profile),
          finish: async () => {
            try {
              plan = planPage((await onboardingApi.completeOnboarding()).data.workout_templates)
            } catch (error) {
              // It has its plan already: the answer to an earlier try got lost on the way.
              if (failureOf(error).status !== 409) throw error
            }
          },
        },
        { profile: profilePayload(from), profileSaved: profileSaved.current },
      )
      if (!outcome.ok) {
        profileSaved.current = outcome.failed === 'finish'
        throw failureOf(outcome.error)
      }
      // Tabs or Paywall is decided on the fresh user (finding #5).
      const fresh = await refreshUser().catch(() => null)
      void queryClient.invalidateQueries({ queryKey: queryKeys.programs.all() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.all() })
      return { plan: plan as PlanPage | null, route: gateRoute(hasBackendAppAccess(fresh ?? user)) }
    },
  })
  const { mutate: startBuild, data: made } = build

  useEffect(() => {
    if (phase === 'build') startBuild(answers)
    // Once per time it gets there; Try Again calls it itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  function leave() {
    if (made) navigation.replace(made.route)
  }

  // The plan is shown when it is there and the climb has been seen to its end.
  useEffect(() => {
    if (phase !== 'build' || !hasClimbed || !made) return
    if (made.plan) setPhase('ready')
    else leave()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, hasClimbed, made])

  const notice = useWaitNotice(phase === 'build' && build.isPending)

  async function startFirstWorkout(templateId: number) {
    try {
      const route = startedSessionRoute(await startSession.mutateAsync(templateId))
      if (!route) return leave()
      // Back from the workout is the dashboard, not this page.
      navigation.reset({ index: 1, routes: [{ name: 'Tabs' }, route] })
    } catch {
      showToast("Couldn't start the workout. Check your connection and try again.", 'error')
    }
  }

  if (phase === 'chat') {
    return (
      <StartChat
        initial={answers}
        opensAt={isBack ? 'gender' : undefined}
        asksHeardFrom={asksHeardFrom}
        onAnswered={(next) => {
          setAnswers(next)
          setHasClimbed(false)
          setPhase('build')
        }}
      />
    )
  }

  // A failed build must not be a dead end. The profile is sent again after the
  // questions, because the answers may have changed in between.
  if (build.isError) {
    return (
      <StartScene>
        <ErrorState message={build.error.message} onRetry={() => startBuild(answers)} />
        <Footer>
          <Button
            label="Back to Questions"
            variant="ghost"
            onPress={() => {
              profileSaved.current = false
              build.reset()
              setIsBack(true)
              setPhase('chat')
            }}
          />
        </Footer>
      </StartScene>
    )
  }

  return (
    <StartScene>
      {phase === 'ready' && made?.plan ? (
        <PlanReady
          plan={made.plan}
          answers={answers}
          freeDays={made.route === 'Tabs' ? freeDays : null}
          hasAccess={made.route === 'Tabs'}
          isStarting={startSession.isPending}
          onStart={() => void startFirstWorkout(made.plan!.days[0].templateId)}
          onLeave={leave}
        />
      ) : (
        <ClimbScene goal={answers.fitness_goal} unit={answers.unit_system} notice={hasClimbed ? notice : null} onEnd={() => setHasClimbed(true)} />
      )}
    </StartScene>
  )
}

/** What to say about a wait that takes longer than the climb: the request has not failed, but silence reads as a freeze. */
function useWaitNotice(isWaiting: boolean): string | null {
  const { isConnected } = useNetInfo()
  const [isSlow, setIsSlow] = useState(false)
  useEffect(() => {
    if (!isWaiting) return
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS)
    return () => {
      clearTimeout(timer)
      setIsSlow(false)
    }
  }, [isWaiting])
  if (!isWaiting) return null
  if (isConnected === false) return 'Waiting for a connection. This will carry on when you are back online.'
  return isSlow ? 'Still working, your connection looks slow.' : null
}

function Footer({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets()
  return <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>{children}</View>
}

const styles = StyleSheet.create({
  footer: { paddingHorizontal: SCREEN.paddingX, paddingTop: 8 },
})
