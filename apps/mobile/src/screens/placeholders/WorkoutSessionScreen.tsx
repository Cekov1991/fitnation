import { useRef, useState, useEffect, useCallback, useMemo } from 'react'
import { AppState, StyleSheet, View, useWindowDimensions } from 'react-native'
import type { NavigationAction } from '@react-navigation/native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, useFrameCallback } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useKeepAwake } from 'expo-keep-awake'
import { usePreventRemove } from '@react-navigation/native'
import { useQueryClient } from '@tanstack/react-query'
import {
  useSession,
  useCompleteSession,
  isExerciseComplete,
  queryKeys,
} from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { ExercisePage } from '../../components/workout-session/ExercisePage'
import { ExerciseNavTabs } from '../../components/workout-session/ExerciseNavTabs'
import { PageOutline } from '../../components/workout-session/PageOutline'
import { PageSlide, type Page } from '../../components/workout-session/PageSlide'
import { SessionDock, sessionDockHeight } from '../../components/workout-session/SessionDock'
import { RestTimer } from '../../components/workout-session/RestTimer'
import { nextExercise, resumeIndex } from '../../components/workout-session/afterRest'
import { aheadOf, landingIndex } from '../../components/workout-session/sessionMoves'
import { WorkoutBar } from '../../components/workout-session/WorkoutBar'
import { SlowSign } from '../../components/workout-session/SlowSign'
import { WorkoutOpening } from '../../components/workout-session/WorkoutOpening'
import { ExerciseTitle, WorkoutHead, WorkoutPhoto } from '../../components/workout-session/WorkoutTop'
import { topSizes } from '../../components/workout-session/topSizes'
import { ErrorState } from '../../components/ui/ErrorState'
import { EmptyState } from '../../components/ui/EmptyState'
import { Button } from '../../components/ui/Button'
import { PageFooter } from '../../components/ui/PageFooter'
import { SCREEN } from '../../constants/layout'
import { MOVE } from '../../constants/motion'
import { useWorkoutAlreadyHere } from '../../hooks/useAlreadyHere'
import { usePageArrived } from '../../hooks/usePageArrived'
import { useCancelWorkout } from '../../hooks/useCancelWorkout'
import { useStartedWorkout } from '../../hooks/useStartedWorkout'
import { useSessionRows } from '../../hooks/useWorkoutRows'
import { openingExercises } from '../../lib/alreadyHere'
import { isComing, rowKey } from '../../lib/comingExercise'
import { glide } from '../../lib/glide'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { ExerciseOptionsMenu } from '../../components/workout-session/ExerciseOptionsMenu'
import { showToast } from '../../lib/toast'
import { startRestAlert, adjustRestAlert, cancelRestAlert } from '../../lib/restTimerAlert'
import type { ExerciseTab } from '../../components/exercises/exerciseTabs'
import type { AppScreenProps } from '../../navigation/types'
import type { CompleteSessionResponse, SessionExerciseDetail, TodayWorkoutResponse } from '@fit-nation/shared'

type Props = AppScreenProps<'WorkoutSession'>

interface SetDraft {
  weight: string
  reps: string
}

const EMPTY_DRAFT: SetDraft = { weight: '', reps: '' }

/** What the first exercise of an empty workout brings with it, and the sets of one that was just added. */
const comesUp = FadeIn.duration(MOVE.in.duration)

const draftKeyOf = ({ session_exercise: row }: SessionExerciseDetail) => `${rowKey('session', row.id)}:${row.exercise_id}`

/**
 * How far into its slide the live page may be drawn. That takes longer than
 * the slide has left, so nothing holds it up, and the sets are there sooner.
 */
const NEARLY_HERE_MS = 330

/**
 * A workout's page. It comes up with the tap: first only its top
 * (`WorkoutOpening`), with what the phone already knows, while the server makes
 * the workout. Once that is here and the page as good as stands still, the live
 * one is drawn underneath and the first one fades away; the tops are the same,
 * so only the sets are seen coming.
 */
export function WorkoutSessionScreen({ route, navigation }: Props) {
  const { colors } = useTheme()
  const { top: topInset, bottom: bottomInset } = useSafeAreaInsets()
  const window = useWindowDimensions()
  const [height, setHeight] = useState(0)
  const arrived = usePageArrived()
  const sessionId = useStartedWorkout(route.params, arrived)
  const [isNearlyHere, setIsNearlyHere] = useState(false)
  useEffect(() => {
    const nearly = setTimeout(() => setIsNearlyHere(true), NEARLY_HERE_MS)
    return () => clearTimeout(nearly)
  }, [])
  const { data, isError } = useSession(Number(sessionId ?? 0))
  const known = useKnownExercises(route.params)
  const image = known[0]?.session_exercise.exercise?.image ?? null

  // Once drawn, the live page stays: a refresh never takes it away.
  const [isLive, setIsLive] = useState(false)
  if (!isLive && (arrived || isNearlyHere) && height > 0 && sessionId != null && (data || isError)) setIsLive(true)

  const [isOpening, setIsOpening] = useState(true)
  const cover = useSharedValue(1)
  const covering = useAnimatedStyle(() => ({ opacity: cover.value }))
  const uncover = useCallback(() => {
    cover.value = glide(0, MOVE.fade, (finished) => {
      'worklet'
      if (finished) scheduleOnRN(setIsOpening, false)
    })
  }, [cover])

  return (
    <View style={[styles.fill, { backgroundColor: colors.bgBase }]} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {isLive && sessionId != null && (
        <View style={styles.fill} onLayout={isOpening ? uncover : undefined}>
          <LiveWorkout sessionId={sessionId} navigation={navigation} screenHeight={height} />
        </View>
      )}
      {isOpening && (
        <Animated.View
          pointerEvents={isLive ? 'none' : 'auto'}
          // Fades as one picture. Piece by piece, the photo and the name would go dark halfway.
          needsOffscreenAlphaCompositing
          renderToHardwareTextureAndroid
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.bgBase }, covering]}
        >
          <WorkoutOpening
            exercises={known}
            image={image}
            sizes={topSizes({ height: (height || window.height) - topInset - bottomInset, hasPhoto: image != null, fontScale: window.fontScale })}
            onCancel={() => navigation.goBack()}
          />
        </Animated.View>
      )}
    </View>
  )
}

/** What the phone knows of a workout before the server has said anything. Looked up once, when the page opens. */
function useKnownExercises({ sessionId, templateId }: Props['route']['params']): SessionExerciseDetail[] {
  const queryClient = useQueryClient()
  const workout = useWorkoutAlreadyHere(templateId ?? 0)
  return useState(() => {
    if (sessionId != null) {
      const session = queryClient.getQueryData(queryKeys.sessions.detail(Number(sessionId)))
      const exercises = (session as { exercises?: SessionExerciseDetail[] } | undefined)?.exercises ?? []
      // The first page only knows how a workout starts: one that goes on further down comes up without it.
      return resumeIndex(exercises) === 0 ? exercises : []
    }
    const today = queryClient.getQueryData<TodayWorkoutResponse['data']>(queryKeys.sessions.today())
    return openingExercises(workout, today?.session)
  })[0]
}

interface LiveWorkoutProps {
  sessionId: string
  navigation: Props['navigation']
  /** Height of the whole screen; less the top, it says how much of a page there is. */
  screenHeight: number
}

function LiveWorkout({ sessionId, navigation, screenHeight }: LiveWorkoutProps) {
  useKeepAwake()
  const { colors } = useTheme()
  const { top: topInset, bottom: bottomInset } = useSafeAreaInsets()
  const window = useWindowDimensions()
  const numericSessionId = Number(sessionId)

  const { data: sessionData, isLoading, refetch } = useSession(numericSessionId)
  // Only with nothing to show: a refresh that fails halfway never takes the workout off the screen.
  const isMissing = !isLoading && !sessionData
  const completeSession = useCompleteSession()
  const cancelWorkout = useCancelWorkout()
  const rows = useSessionRows(numericSessionId)

  const [currentIndex, setCurrentIndex] = useState(() => resumeIndex(sessionData?.exercises ?? []))

  // Confirmation dialog state
  const [backInterceptAction, setBackInterceptAction] = useState<NavigationAction | null>(null)
  const [cancelVisible, setCancelVisible] = useState(false)
  const [finishVisible, setFinishVisible] = useState(false)
  const [removeExerciseVisible, setRemoveExerciseVisible] = useState(false)
  // The exercise whose options menu is open — not necessarily the current one,
  // since every nav tab carries its own ⋯ button. Held as the exercise itself
  // rather than an index: indices shift under a refetch, and every action needs
  // the detail anyway.
  const [menuExercise, setMenuExercise] = useState<SessionExerciseDetail | null>(null)
  // What was tapped in that menu, until it has slid away.
  const afterMenuRef = useRef<(() => void) | null>(null)
  const [removeExerciseName, setRemoveExerciseName] = useState<string>('')
  const removeExerciseRefId = useRef<number | null>(null)
  // Exercise to land on once a removal is reflected in the refetched list.
  const pendingLandingIdRef = useRef<number | null>(null)

  // Rest timer lives here, not in the page, so it survives switching exercise.
  // restRunId is bumped on every start and used as RestTimer's key: restarting
  // a rest of the same duration must reset the countdown, and a prop-keyed
  // effect alone would not notice an unchanged `seconds`.
  const [restSeconds, setRestSeconds] = useState(0)
  const [restRunId, setRestRunId] = useState(0)
  const isRestRunning = restSeconds > 0

  // Draft set input, so a half-typed set survives a glance at another exercise.
  // Keyed by session_exercise id *and* exercise_id: a swap updates the row in
  // place (`$sessionExercise->update(['exercise_id' => …])`), so the id alone
  // would hand a weight typed for Bench Press to the movement that replaced it.
  const [drafts, setDrafts] = useState<Record<string, SetDraft>>({})

  // Clock driven on the UI thread — no setState every second.
  // SharedValue so both the JS thread and the UI-thread worklet can write to it safely.
  const startTimeSV = useSharedValue(Date.now())
  const elapsedSV = useSharedValue(0)
  useFrameCallback(() => {
    elapsedSV.value = Math.floor((Date.now() - startTimeSV.value) / 1000)
  })

  // Tracks intentional exits so usePreventRemove lets them through
  const isCleanExitRef = useRef(false)

  // A workout that couldn't be loaded can be left without a question: it stays as it is on the server.
  usePreventRemove(!isMissing, ({ data }) => {
    if (isCleanExitRef.current) {
      navigation.dispatch(data.action)
      return
    }
    setBackInterceptAction(data.action)
  })

  // Sync start time from server and correct clock on app foreground
  useEffect(() => {
    if (sessionData?.performed_at) {
      startTimeSV.value = new Date(sessionData.performed_at).getTime()
    }
  }, [sessionData?.performed_at])

  useEffect(() => {
    const sub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        elapsedSV.value = Math.floor((Date.now() - startTimeSV.value) / 1000)
      }
    })
    return () => sub.remove()
  }, [elapsedSV])

  // One that was just added or swapped in is there at once; its sets come with the server's answer.
  const exercises: SessionExerciseDetail[] = useMemo(() => (sessionData as any)?.exercises ?? [], [sessionData])
  const exerciseCount = exercises.length

  // Move to the landing exercise as soon as the removal shows up in the list,
  // which the hook's optimistic onMutate makes immediate. Deliberately the only
  // place that sets the index for a removal: setting it here *and* eagerly
  // before the request is what made the tab strip animate twice. Worked out
  // during render, because the index means another exercise the moment the list
  // shrinks: an effect alone would first show that one, and slide it in.
  const landing = landingIndex(exercises, pendingLandingIdRef.current, removeExerciseRefId.current)

  // Clamp during render too, not only in the effect below: an effect runs after
  // commit, so a list that shrinks by any other path (focus refetch, another
  // client) would paint the empty state for a frame with an out-of-range
  // index.
  const safeIndex = landing ?? (exerciseCount > 0 ? Math.min(currentIndex, exerciseCount - 1) : 0)

  useEffect(() => {
    if (landing == null) return
    pendingLandingIdRef.current = null
    setCurrentIndex(landing)
    // On the list too: a second removal can land on the same index as the first.
  }, [landing, exercises])

  useEffect(() => {
    if (landing == null && currentIndex >= exerciseCount && exerciseCount > 0) {
      setCurrentIndex(exerciseCount - 1)
    }
  }, [landing, currentIndex, exerciseCount])

  const currentExercise: SessionExerciseDetail | undefined =
    exerciseCount > 0 ? exercises[safeIndex] : undefined
  const draftKey = currentExercise != null ? draftKeyOf(currentExercise) : null
  const [wasBlank] = useState(currentExercise === undefined)
  // The ones whose sets are still to come, to fade them in when they do.
  const cameRef = useRef(new Set<string>())
  useEffect(() => {
    exercises.forEach((detail) => (isComing(detail) ? cameRef.current.add(draftKeyOf(detail)) : cameRef.current.delete(draftKeyOf(detail))))
  }, [exercises])

  const goToPage = useCallback((idx: number) => {
    setCurrentIndex(idx)
  }, [])

  // Read through a ref so handleStartRest keeps a stable identity for ExercisePage.
  const aroundRef = useRef<{ here?: SessionExerciseDetail; next: SessionExerciseDetail | null }>({ next: null })
  aroundRef.current = { here: currentExercise, next: nextExercise(exercises, safeIndex) }
  // The exercise the rest leads to: the one the phone's notification is about.
  const afterRestIdRef = useRef<number | null>(null)

  // 0013 R1: the OS-side alert is scheduled at rest start and cancelled on
  // every way a rest ends, so the phone interrupts the user even when locked.
  const handleStartRest = useCallback((seconds: number, nextSet: string | null) => {
    const { here, next } = aroundRef.current
    afterRestIdRef.current = (nextSet != null ? here : next)?.session_exercise.id ?? null
    setRestSeconds(seconds)
    setRestRunId(id => id + 1)
    startRestAlert({ seconds, next: nextSet ?? next?.session_exercise.exercise?.name ?? null })
  }, [])

  // 0013 R13: who leaves the app during a rest comes back to that exercise.
  // Turned on the way out, not on the tap: Android's notification can't say
  // that it was tapped, and this way the page is there when the app opens.
  useEffect(() => {
    if (!isRestRunning) return
    const sub = AppState.addEventListener('change', (state) => {
      const index = exercises.findIndex((detail) => detail.session_exercise.id === afterRestIdRef.current)
      if (state === 'background' && index !== -1) setCurrentIndex(index)
    })
    return () => sub.remove()
  }, [isRestRunning, exercises])

  // Skip: the user is looking at the screen, so the OS alert is unwanted.
  const handleRestSkipped = useCallback(() => {
    setRestSeconds(0)
    cancelRestAlert()
  }, [])

  // Zero: the ring is seen reaching it, so in the foreground the OS alert
  // would be a duplicate. In the background the JS clock can still
  // reach zero (Android keeps the process alive for the service) — there the
  // alert is the whole point, so leave it to the OS side; the service posts it.
  const handleRestCompleted = useCallback(() => {
    setRestSeconds(0)
    if (AppState.currentState === 'active') cancelRestAlert()
  }, [])

  // Leaving the screen by any path — including an unmount we did not
  // orchestrate — must not leave an alert armed.
  useEffect(() => () => {
    cancelRestAlert()
  }, [])

  const handleLogWeightChange = useCallback(
    (value: string) => {
      if (draftKey == null) return
      setDrafts(prev => ({
        ...prev,
        [draftKey]: { ...(prev[draftKey] ?? EMPTY_DRAFT), weight: value },
      }))
    },
    [draftKey]
  )

  const handleLogRepsChange = useCallback(
    (value: string) => {
      if (draftKey == null) return
      setDrafts(prev => ({
        ...prev,
        [draftKey]: { ...(prev[draftKey] ?? EMPTY_DRAFT), reps: value },
      }))
    },
    [draftKey]
  )

  // Strictly forward — the button says "Next Exercise" and carries a right
  // arrow. Wrapping back to an earlier incomplete exercise would contradict
  // that, and would trap the user on any exercise that can never read complete
  // (null/0 target_sets, or a log orphaned above target — specs 0005 / 0007).
  const nextFrom = useCallback(
    (from: number): number | null => {
      for (let i = from + 1; i < exerciseCount; i++) {
        if (!isExerciseComplete(exercises[i])) return i
      }
      return from + 1 < exerciseCount ? from + 1 : null
    },
    [exercises, exerciseCount]
  )
  const nextIndex = useMemo(() => nextFrom(safeIndex), [nextFrom, safeIndex])

  const handleNext = useCallback(() => {
    if (nextIndex != null) setCurrentIndex(nextIndex)
  }, [nextIndex])

  const handleView = useCallback(
    (detail: SessionExerciseDetail | undefined, tab: ExerciseTab) => {
      const exerciseId = detail?.session_exercise.exercise_id
      if (exerciseId != null) {
        navigation.navigate('WorkoutSessionExerciseDetail', { sessionId, exerciseId, tab })
      }
    },
    [navigation, sessionId]
  )

  const handleSwap = useCallback(
    (detail: SessionExerciseDetail | undefined) => {
      if (!detail) return
      navigation.navigate('WorkoutPreviewExercisePicker', {
        sessionId,
        swapExerciseId: detail.session_exercise.id,
        swapMuscleGroupId: detail.session_exercise.exercise?.muscle_groups?.find(m => m.is_primary)?.id.toString(),
        swapping: {
          exerciseId: detail.session_exercise.exercise_id,
          inWorkout: exercises.map(ex => ex.session_exercise.exercise_id),
        },
      })
    },
    [navigation, sessionId, exercises]
  )

  const handleRemove = useCallback(
    (detail: SessionExerciseDetail | undefined) => {
      if (!detail) return
      if (exerciseCount <= 1) {
        showToast('The workout needs at least one exercise.', 'error')
        return
      }
      removeExerciseRefId.current = detail.session_exercise.id
      setRemoveExerciseName(detail.session_exercise.exercise?.name ?? 'this exercise')
      setRemoveExerciseVisible(true)
    },
    [exerciseCount]
  )

  const performRemoveExercise = () => {
    const exerciseId = removeExerciseRefId.current
    if (exerciseId == null) return

    // Name the destination by id, not index: the optimistic removal reshuffles
    // indices the moment the mutation fires. Removing the exercise on screen
    // lands on the one after it, falling back to the one before when it was
    // last; removing any other exercise (reachable from every tab's menu) must
    // not drag the user off the one they are logging, so they stay put.
    const removingIdx = exercises.findIndex(ex => ex.session_exercise.id === exerciseId)
    if (removingIdx !== -1) {
      const landing =
        removingIdx === safeIndex
          ? exercises[removingIdx + 1] ?? exercises[removingIdx - 1]
          : currentExercise
      pendingLandingIdRef.current = landing?.session_exercise.id ?? null
    }

    void rows.remove(exerciseId, removeExerciseName)
  }

  const handleFinish = useCallback(() => {
    setFinishVisible(true)
  }, [])

  const performFinish = async () => {
    try {
      const result: CompleteSessionResponse = await completeSession.mutateAsync({ sessionId: numericSessionId })
      isCleanExitRef.current = true
      cancelRestAlert()
      navigation.replace('WorkoutSummary', {
        sessionId,
        newPrs: result.new_prs ?? [],
      })
    } catch (error) {
      console.error('Failed to complete session:', error)
      // isCleanExitRef stays false and no navigation fires, so the user is left
      // on the session with Finish tappable again. Their sets are already
      // persisted one by one — say so, or a failed finish reads as a lost workout.
      showToast("Couldn't finish the workout. Your sets are saved — try again.", 'error')
    }
  }

  const handleCancel = useCallback(() => {
    setCancelVisible(true)
  }, [])

  /** The page closes as soon as the question is gone; the server hears of it meanwhile. */
  const cancelAndLeave = (leave: () => void) => {
    isCleanExitRef.current = true
    cancelRestAlert()
    leave()
    void cancelWorkout(numericSessionId)
  }

  // The menu's three actions differ only in which handler they call; all three
  // wait until the menu has slid away, so it is never left open over a
  // navigation, and because an iPhone can't open "Remove Exercise?" before.
  const runOnMenuExercise = useCallback(
    (fn: (detail: SessionExerciseDetail | undefined) => void) => {
      const target = menuExercise ?? undefined
      afterMenuRef.current = () => fn(target)
      setMenuExercise(null)
    },
    [menuExercise]
  )
  const handleMenuClosed = useCallback(() => {
    const run = afterMenuRef.current
    afterMenuRef.current = null
    run?.()
  }, [])

  const handleAddExercise = useCallback(() => {
    navigation.navigate('WorkoutPreviewExercisePicker', { sessionId })
  }, [navigation, sessionId])

  if (isMissing) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.bgBase, paddingTop: topInset }]}>
        <ErrorState what="your workout" onRetry={() => refetch()} />
        <PageFooter>
          <Button label="Go Back" variant="secondary" onPress={() => navigation.goBack()} />
        </PageFooter>
      </View>
    )
  }

  const allDone = exerciseCount > 0 && exercises.every(isExerciseComplete)

  // What the rest timer and the Finish button take of the page's bottom: now, and at most.
  const covered = sessionDockHeight({ timer: isRestRunning, finish: allDone, inset: bottomInset })
  const room = sessionDockHeight({ timer: true, finish: allDone, inset: bottomInset })

  const openMenu = () => currentExercise && !isComing(currentExercise) && setMenuExercise(currentExercise)
  const image = currentExercise?.session_exercise.exercise?.image ?? null
  const top = topSizes({
    height: screenHeight - topInset - bottomInset,
    hasPhoto: image != null,
    fontScale: window.fontScale,
  })
  const pageHeight = screenHeight - topInset - top.head - top.strip

  // The open exercise, and the ones drawn before they are opened. Those get
  // everything anew when they are, so what they are handed here only has to look right.
  const pageOf = (detail: SessionExerciseDetail, index: number): Page => {
    const key = draftKeyOf(detail)
    const draft = drafts[key] ?? EMPTY_DRAFT
    return {
      key,
      rowId: detail.session_exercise.id,
      index,
      node: isComing(detail) ? (
        <SlowSign key="coming" />
      ) : (
        <Animated.View key="sets" entering={cameRef.current.has(key) ? comesUp : undefined} style={styles.fill}>
          <ExercisePage
            exerciseDetail={detail}
            sessionId={numericSessionId}
            active={index === safeIndex}
            logWeight={draft.weight}
            logReps={draft.reps}
            onLogWeightChange={handleLogWeightChange}
            onLogRepsChange={handleLogRepsChange}
            isRestRunning={isRestRunning}
            onStartRest={handleStartRest}
            onNext={nextFrom(index) != null ? handleNext : undefined}
            onSwap={() => handleSwap(detail)}
            onOpenHistory={() => handleView(detail, 'performance')}
            onOpenHowTo={() => handleView(detail, 'guidance')}
            pageHeight={pageHeight}
            covered={covered}
            room={room}
          />
        </Animated.View>
      ),
    }
  }
  const ahead = aheadOf(exerciseCount, safeIndex, nextIndex)

  return (
    <View style={[styles.fill, { backgroundColor: colors.bgBase }]}>
      {currentExercise && <WorkoutPhoto image={image} sizes={top} takesOver={!wasBlank} />}
      {/* Not a SafeAreaView: on an iPhone it measures itself here, and drawn while
          the page still slides in it finds no top edge, and stays under the clock. */}
      <View style={[styles.fill, { paddingTop: topInset }]}>
        <WorkoutBar
          elapsedSV={elapsedSV}
          index={safeIndex}
          count={exerciseCount}
          onCancel={handleCancel}
          onFinish={handleFinish}
          isFinishing={completeSession.isPending}
        />

        {currentExercise && draftKey && (
          <Animated.View entering={wasBlank ? comesUp : undefined}>
            <WorkoutHead sizes={top}>
              <PageSlide
                page={draftKey}
                rowId={currentExercise.session_exercise.id}
                index={safeIndex}
              >
                <ExerciseTitle name={currentExercise.session_exercise.exercise?.name ?? `Exercise ${safeIndex + 1}`} onOpenMenu={openMenu} />
              </PageSlide>
              <View style={{ height: top.strip }}>
                <ExerciseNavTabs
                  exercises={exercises}
                  currentIndex={safeIndex}
                  onSelect={goToPage}
                  onOpenMenu={setMenuExercise}
                  onAddExercise={handleAddExercise}
                />
              </View>
            </WorkoutHead>
          </Animated.View>
        )}

        {/* Current exercise. keyboard-controller's KAV on both platforms,
            deliberately: 341b495 replaced the old `Platform.OS === 'ios'` split
            because edge-to-edge (app.json `edgeToEdgeEnabled`) stops adjustResize
            from resizing the window, so Android has nothing insetting the
            ScrollView without it. Around the sliding pages, not inside one: it
            measures itself against the screen, and only here does it know where
            it stands. */}
        <KeyboardAvoidingView behavior="padding" style={styles.fill}>
          {currentExercise && draftKey ? (
            <PageSlide
              page={draftKey}
              rowId={currentExercise.session_exercise.id}
              index={safeIndex}
              ahead={() => ahead.map((i) => pageOf(exercises[i], i))}
              outline={<PageOutline />}
              aheadKey={ahead.map((i) => draftKeyOf(exercises[i])).join()}
            >
              {pageOf(currentExercise, safeIndex).node}
            </PageSlide>
          ) : (
            <EmptyState
              title="No exercises added"
              description="Add an exercise to get this session going."
              action={{ label: 'Add Exercise', onPress: handleAddExercise }}
            />
          )}
        </KeyboardAvoidingView>
      </View>

      {/* The rest timer lives outside the page so it outlives an exercise
          switch; the Finish button comes once all sets are done. */}
      <SessionDock
        resting={isRestRunning}
        timer={
          <RestTimer
            key={restRunId}
            seconds={restSeconds}
            onComplete={handleRestCompleted}
            onSkip={handleRestSkipped}
            onAdjust={adjustRestAlert}
          />
        }
        finishing={allDone}
        finish={
          <Button
            label="Finish Workout"
            variant="primary"
            onPress={handleFinish}
            loading={completeSession.isPending}
            style={{ marginHorizontal: SCREEN.paddingX }}
          />
        }
      />

      <ExerciseOptionsMenu
        name={menuExercise?.session_exercise.exercise?.name ?? 'Exercise'}
        visible={menuExercise != null}
        onClose={() => setMenuExercise(null)}
        onClosed={handleMenuClosed}
        onView={() => runOnMenuExercise((detail) => handleView(detail, 'guidance'))}
        onSwap={() => runOnMenuExercise(handleSwap)}
        onRemove={() => runOnMenuExercise(handleRemove)}
        canRemove={exerciseCount > 1}
        loggedSets={menuExercise?.logged_sets.length ?? 0}
      />

      <ConfirmDialog
        visible={!!backInterceptAction}
        onClose={() => setBackInterceptAction(null)}
        title="Cancel Workout?"
        message="Are you sure you want to cancel this workout? Your progress will be lost."
        confirmLabel="Cancel Workout"
        cancelLabel="Keep Going"
        destructive
        leavesPage
        onConfirm={() => backInterceptAction && cancelAndLeave(() => navigation.dispatch(backInterceptAction))}
      />

      <ConfirmDialog
        visible={cancelVisible}
        onClose={() => setCancelVisible(false)}
        title="Cancel Workout?"
        message="Are you sure you want to cancel this workout? Your progress will be lost."
        confirmLabel="Cancel Workout"
        cancelLabel="Keep Going"
        destructive
        leavesPage
        onConfirm={() => cancelAndLeave(() => navigation.goBack())}
      />

      <ConfirmDialog
        visible={finishVisible}
        onClose={() => setFinishVisible(false)}
        title="Finish Workout?"
        message="Are you sure you want to end this session?"
        confirmLabel="Finish"
        cancelLabel="Keep Going"
        leavesPage
        onConfirm={performFinish}
      />

      <ConfirmDialog
        visible={removeExerciseVisible}
        onClose={() => setRemoveExerciseVisible(false)}
        title="Remove Exercise?"
        message={`Remove "${removeExerciseName}" from the workout?`}
        confirmLabel="Remove"
        destructive
        onConfirm={performRemoveExercise}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
})
