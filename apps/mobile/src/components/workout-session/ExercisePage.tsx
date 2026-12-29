import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Keyboard } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import * as Haptics from 'expo-haptics'
import { ArrowRight, Info, Plus } from 'lucide-react-native'
import {
  useLogSet,
  useUpdateSet,
  useDeleteSet,
  useUpdateSessionExercise,
  useWeightUnit,
  isProvisionalSetLogId,
  persistedSetLogId,
  allowsWeightLogging,
  buildSlots,
  exerciseTargets,
  isExerciseComplete,
  queryKeys,
  removeSet,
  suggestedWeight,
  withAlpha,
  formatWeight,
} from '@fit-nation/shared'
import { DEAF_MS } from '../../constants/motion'
import { useTheme } from '../../context/ThemeContext'
import { BUTTON, Button, useButtonContentColor } from '../ui/Button'
import { SoftList, type SoftItem } from '../ui/SoftList'
import type { Rest } from '../ui/softListMoves'
import { CompletedSetRow, PendingSetRow } from './SetRow'
import { SetLogCard } from './SetLogCard'
import { SetEditCard } from './SetEditCard'
import { progressionCopy } from './progressionCopy'
import { draftWeight } from './draftWeight'
import { weightBadgeFor } from './setLogHints'
import { labelAfter, setLabel } from './afterRest'
import { scrollToShow } from './sessionMoves'
import { ExerciseInfoSheet } from './ExerciseInfoSheet'
import { SetOptionsMenu } from './SetOptionsMenu'
import { showToast } from '../../lib/toast'
import type { SessionExerciseDetail } from '@fit-nation/shared'

// Tracks which session_exercise ids have had a background default-patch
// attempted this app session, so remounts don't re-fire it. Note this page now
// remounts on every exercise switch (one page is rendered at a time), so the
// guard is what keeps a PATCH from firing each time the user flips between two
// exercises. It records *attempts*, so a failed patch is never retried — see
// docs/specs/0007-default-target-autopatch-never-retries.md.
const autoFixedSessionExerciseIds = new Set<number>()

// The progression banner's answer per exercise, for this app session: "Use
// <lighter>" fills the Weight field (buildSlots then carries it to the sets
// after), "Keep" stays with today's suggestion. Held here rather than in the page, which remounts on
// every exercise switch; like the screen's drafts, an app restart forgets it.
// Keyed like the drafts, so a swapped-in exercise never inherits the answer.
type ProgressionChoice = { kind: 'lowered'; weight: number } | { kind: 'kept' }
const progressionChoices = new Map<string, ProgressionChoice>()

/** The list of sets: where it starts on the page, and the space between two of its rows. */
const LIST = { top: 28, gap: 10 } as const

/** A set's place in the list, whatever it shows there. */
const placeOfSet = (setNumber: number) => `set-${setNumber}`

interface ExercisePageProps {
  exerciseDetail: SessionExerciseDetail
  sessionId: number
  /** Draft set input, owned by the screen so it survives an exercise switch. */
  logWeight: string
  logReps: string
  onLogWeightChange: (v: string) => void
  onLogRepsChange: (v: string) => void
  /** The rest timer lives outside this page so it outlives an exercise switch. */
  isRestRunning: boolean
  /** `nextSet`: the set after the rest, for the phone's alert. Null once this exercise is done. */
  onStartRest: (seconds: number, nextSet: string | null) => void
  onNext?: () => void
  /** Height of the page, also while the keyboard makes it shorter. */
  pageHeight: number
  /** How much of its bottom the rest timer and the Finish button cover right now. */
  covered: number
  /** What they cover at most: kept free at the end, so the last button can always be scrolled clear. */
  room: number
}

export function ExercisePage({
  exerciseDetail,
  sessionId,
  logWeight,
  logReps,
  onLogWeightChange,
  onLogRepsChange,
  isRestRunning,
  onStartRest,
  onNext,
  pageHeight,
  covered,
  room,
}: ExercisePageProps) {
  const { colors } = useTheme()
  // Computed once here and passed down; the set cards/rows stay presentational.
  const weightUnit = useWeightUnit()
  const logSet = useLogSet()
  const queryClient = useQueryClient()
  const updateSet = useUpdateSet()
  const deleteSet = useDeleteSet()
  const updateSessionExercise = useUpdateSessionExercise()

  const [editingLogId, setEditingLogId] = useState<number | null>(null)
  const [editWeight, setEditWeight] = useState('')
  const [editReps, setEditReps] = useState('')

  const [setMenuSetNumber, setSetMenuSetNumber] = useState<number | null>(null)
  // PROTOTYPE (variant D): the reference blocks moved behind the ⓘ sheet.
  const [infoOpen, setInfoOpen] = useState(false)

  const { session_exercise, logged_sets, previous_sets } = exerciseDetail
  const exercise = session_exercise.exercise

  // The progression banner's one choice (see progressionChoices): "Use
  // <lighter>" fills the Weight field; "Keep" just dismisses.
  const choiceKey = `${session_exercise.id}:${session_exercise.exercise_id}`
  const [progressionChoice, setProgressionChoice] = useState(() => progressionChoices.get(choiceKey) ?? null)
  const chooseProgression = (choice: ProgressionChoice) => {
    progressionChoices.set(choiceKey, choice)
    setProgressionChoice(choice)
  }
  const loweredWeight = progressionChoice?.kind === 'lowered' ? progressionChoice.weight : null

  // Fall back to sane defaults so the UI is always usable even when the server
  // row has null targets. A background patch (see effect below) persists these.
  const { sets: targetSets, minReps, maxReps } = exerciseTargets(exerciseDetail)
  const progressionMode = session_exercise.progression_mode
  const progressionStatus = session_exercise.progression_status ?? 'no_history'
  const allowWeightLogging = allowsWeightLogging(exercise)

  // The read model decides the rows: the target, or further if the user logged past it (0005).
  const slots = useMemo(() => buildSlots(exerciseDetail), [exerciseDetail])

  const firstPending = slots.find(s => s.kind === 'pending')
  const firstPendingSetNumber = firstPending?.setNumber ?? null
  // After the first set this is the weight just logged (buildSlots carries it),
  // so a lighter weight taken from the banner holds without its own rule here.
  const defaultWeight = firstPending?.kind === 'pending' ? firstPending.prefill.weight : null
  const defaultReps = firstPending?.kind === 'pending' ? firstPending.prefill.reps : minReps

  const suggestion = suggestedWeight(exerciseDetail)
  const banner = useMemo(
    () =>
      progressionCopy({
        status: progressionStatus,
        progressionMode,
        weighted: allowWeightLogging,
        weightUnit,
        targetWeight: suggestion,
        weightStep: session_exercise.weight_step,
        loweredWeight: session_exercise.target_weight_lowered,
        maxTargetReps: maxReps,
        totalRepsPrevious: session_exercise.total_reps_previous,
        totalRepsTarget: session_exercise.total_reps_target,
        previousWeight: previous_sets[0]?.weight ?? null,
      }),
    [progressionStatus, progressionMode, allowWeightLogging, weightUnit, suggestion, session_exercise, maxReps, previous_sets]
  )
  const weightBadge = weightBadgeFor({
    allowWeightLogging,
    loggedSets: logged_sets.length,
    lowered: loweredWeight != null,
    status: progressionStatus,
    suggestedWeight: suggestion,
  })

  // logSet is deliberately absent: it is optimistic, so an in-flight log is
  // not a reason to grey out the rest of the page.
  const anyLoading =
    updateSet.isPending ||
    deleteSet.isPending ||
    updateSessionExercise.isPending

  const isComplete = isExerciseComplete(exerciseDetail)
  const nextColor = useButtonContentColor('primary')

  // Silently patch missing targets on the server the first time we see them.
  // The UI always uses the defaults above so this never blocks interaction.
  const hasMissingTargets =
    !session_exercise.target_sets ||
    (!session_exercise.min_target_reps && !session_exercise.max_target_reps)

  useEffect(() => {
    if (!hasMissingTargets) return
    if (autoFixedSessionExerciseIds.has(session_exercise.id)) return
    autoFixedSessionExerciseIds.add(session_exercise.id)
    updateSessionExercise.mutate({
      sessionId,
      exerciseId: session_exercise.id,
      data: {
        target_sets: targetSets,
        min_target_reps: minReps,
        max_target_reps: maxReps,
      },
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMissingTargets, session_exercise.id])

  // The rest timer lies over the bottom of the page. What the user needs next,
  // the open set or the way on once there is none, must not end up under it:
  // the page scrolls just far enough, and only when it would.
  const nextPlace = firstPendingSetNumber != null ? placeOfSet(firstPendingSetNumber) : onNext ? 'next' : null
  const scrollRef = useRef<ScrollView>(null)
  const scrolledRef = useRef(0)
  const restsRef = useRef<Record<string, Rest> | null>(null)
  const shownPlaceRef = useRef(nextPlace)
  const still = useReducedMotion()

  const showNext = (animated: boolean) => {
    const rest = nextPlace != null ? restsRef.current?.[nextPlace] : undefined
    if (!rest || pageHeight <= 0) return
    const to = scrollToShow({
      block: { top: LIST.top + rest.top, bottom: LIST.top + rest.bottom - LIST.gap },
      scrolled: scrolledRef.current,
      height: pageHeight,
      covered,
      air: LIST.gap,
    })
    if (to !== null) scrollRef.current?.scrollTo({ y: to, animated: animated && !still })
  }

  const handleMeasured = (rests: Record<string, Rest>) => {
    const isNew = restsRef.current === null
    restsRef.current = rests
    // A page that opens stays at its top, unless the timer is already up: then
    // it slides in with the set in view.
    if (isNew ? !isRestRunning : shownPlaceRef.current === nextPlace) return
    shownPlaceRef.current = nextPlace
    showNext(!isNew)
  }

  // The set whose typed numbers are on their way into the list. They are
  // cleared when its row lands, not on the tap: in between, the card would fall
  // back to the suggestion for a moment.
  const [loggingSet, setLoggingSet] = useState<number | null>(null)
  const landed = loggingSet != null && loggingSet !== firstPendingSetNumber
  const typedWeight = landed ? '' : logWeight
  const typedReps = landed ? '' : logReps
  useEffect(() => {
    if (!landed) return
    // A moment later: changed right here, the page would be drawn a second
    // time before the phone shows the first, and the card would start late.
    setTimeout(() => {
      setLoggingSet(null)
      onLogWeightChange('')
      onLogRepsChange('')
    }, 0)
  }, [landed, onLogWeightChange, onLogRepsChange])

  // Started with the timer button, where no set was logged and nothing in the
  // list changes. After a logged set the list says when it knows its new places.
  useEffect(() => {
    if (isRestRunning && loggingSet == null) showNext(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRestRunning])

  // The next card glides in under the finger: a second tap this soon would log it too.
  const loggedAtRef = useRef(0)

  // What the open card stands for: the typed numbers, else the suggested ones.
  const openReps = parseInt(logReps || '', 10)
  const repsToLog = isNaN(openReps) || openReps <= 0 ? defaultReps : openReps
  const weightToLog = allowWeightLogging ? draftWeight(logWeight, defaultWeight) : 0

  const handleLog = useCallback(async () => {
    if (firstPendingSetNumber == null) return
    if (Date.now() - loggedAtRef.current < DEAF_MS) return
    if (weightToLog == null || repsToLog <= 0) return
    loggedAtRef.current = Date.now()

    // useLogSet puts the row on screen in onMutate, so everything that belongs
    // to "the set is logged" fires here rather than after the round trip —
    // waiting would leave the haptic and the rest timer trailing the row the
    // user is already looking at. Undone below if the log fails.
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    // The set card stays the same view for the next set, so it would keep the keyboard too.
    Keyboard.dismiss()
    // The set first and the rest right after it: that way the page is drawn
    // once with both, and the card moves with the tap and not a moment later.
    const logging = logSet.mutateAsync({
      sessionId,
      data: {
        workout_session_exercise_id: session_exercise.id,
        exercise_id: session_exercise.exercise_id,
        set_number: firstPendingSetNumber,
        weight: weightToLog,
        reps: repsToLog,
        rest_seconds: session_exercise.rest_seconds ?? undefined,
      },
    })
    setLoggingSet(firstPendingSetNumber)
    if (session_exercise.rest_seconds && session_exercise.rest_seconds > 0) {
      const logged = { setNumber: firstPendingSetNumber, weight: weightToLog, reps: repsToLog }
      onStartRest(session_exercise.rest_seconds, labelAfter(exerciseDetail, logged, weightUnit))
    }

    try {
      await logging
    } catch (err) {
      console.error('Log set failed:', err)
      // The row has just rolled back out of the list, so hand the typed values
      // back rather than making the user retype them.
      setLoggingSet(null)
      onLogWeightChange(logWeight)
      onLogRepsChange(logReps)
      showToast("Couldn't save that set. Check your connection and try again.", 'error')
    }
  }, [
    firstPendingSetNumber,
    logReps,
    logWeight,
    repsToLog,
    weightToLog,
    logSet,
    sessionId,
    exerciseDetail,
    session_exercise,
    weightUnit,
    onLogWeightChange,
    onLogRepsChange,
    onStartRest,
  ])

  const handleStartTimer = () => {
    if (session_exercise.rest_seconds && session_exercise.rest_seconds > 0) {
      // The timer comes up at the bottom, where an open keyboard would hide it.
      Keyboard.dismiss()
      // No set was logged: the open one is what comes after the rest.
      onStartRest(
        session_exercise.rest_seconds,
        firstPendingSetNumber == null
          ? null
          : setLabel({ setNumber: firstPendingSetNumber, weight: weightToLog, reps: repsToLog }, slots.length, weightUnit)
      )
    }
  }

  const handleAddSet = useCallback(async () => {
    try {
      await updateSessionExercise.mutateAsync({
        sessionId,
        exerciseId: session_exercise.id,
        data: { target_sets: targetSets + 1 },
      })
    } catch (err) {
      console.error('Add set failed:', err)
      showToast("Couldn't change the number of sets.", 'error')
    }
  }, [sessionId, session_exercise.id, targetSets, updateSessionExercise])

  const handleOpenSetMenu = useCallback((setNumber: number) => {
    setSetMenuSetNumber(setNumber)
  }, [])

  const activeSlot =
    setMenuSetNumber != null ? slots.find(s => s.setNumber === setMenuSetNumber) : null
  const activeLogId = activeSlot?.kind === 'completed' ? activeSlot.setLogId : null
  // A row logged optimistically carries a negative id until the server replies.
  // Edit and remove both address the server by that id, so neither is offered
  // for the one request's worth of time in which the row is still provisional.
  const isActiveSlotProvisional = isProvisionalSetLogId(activeLogId)
  const canEditSet = activeLogId != null && !isActiveSlotProvisional
  // Any set can be removed as long as at least one set remains. The server
  // re-sequences the remaining sets' set_number after a delete.
  const canRemoveSet = setMenuSetNumber != null && targetSets > 1 && !isActiveSlotProvisional

  const handleEditFromMenu = () => {
    if (activeSlot?.kind === 'completed') {
      setEditingLogId(activeSlot.setLogId)
      setEditWeight(activeSlot.weight.toString())
      setEditReps(activeSlot.reps.toString())
    }
    setSetMenuSetNumber(null)
  }

  const handleSaveEdit = useCallback(async () => {
    // The menu already refuses to open an edit on a provisional row; this is
    // the guard for anything that reaches the handler another way.
    const editingId = persistedSetLogId(editingLogId)
    if (editingId == null) return
    const weight = allowWeightLogging
      ? parseFloat(editWeight || '0')
      : 0
    const reps = parseInt(editReps || '0', 10)
    if (isNaN(reps) || reps <= 0) return

    try {
      await updateSet.mutateAsync({
        sessionId,
        setLogId: editingId,
        data: { weight: isNaN(weight) ? 0 : weight, reps },
      })
      setEditingLogId(null)
    } catch (err) {
      console.error('Update set failed:', err)
      showToast("Couldn't update the set.", 'error')
    }
  }, [editingLogId, editWeight, editReps, allowWeightLogging, updateSet, sessionId])

  const handleCancelEdit = () => {
    setEditingLogId(null)
  }

  const handleRemoveFromMenu = useCallback(async () => {
    if (!activeSlot) return
    if (targetSets <= 1) {
      showToast('Remove the exercise instead of the last set.', 'error')
      return
    }
    // The menu already refuses a provisional row; this is the guard for anything else.
    if (activeSlot.kind === 'completed' && persistedSetLogId(activeSlot.setLogId) == null) {
      setSetMenuSetNumber(null)
      return
    }
    // One owner for the two writes and their compensation (0026 / 0006).
    const outcome = await removeSet(
      {
        deleteSet: vars => deleteSet.mutateAsync(vars),
        updateSessionExercise: vars => updateSessionExercise.mutateAsync(vars),
        resyncSession: id => queryClient.invalidateQueries({ queryKey: queryKeys.sessions.detail(id) }),
      },
      {
        sessionId,
        sessionExerciseId: session_exercise.id,
        setLogId: activeSlot.kind === 'completed' ? persistedSetLogId(activeSlot.setLogId) : null,
        targetSets,
      }
    )
    // Closed either way: the menu is a native Modal, and a toast raised
    // underneath one is invisible. On failure the row count is simply
    // unchanged, which the reopened list shows plainly enough.
    setSetMenuSetNumber(null)
    if (!outcome.ok) {
      console.error('Remove set failed:', outcome.error)
      showToast(
        outcome.failed === 'delete' ? "Couldn't remove that set." : "Couldn't change the number of sets.",
        'error'
      )
    }
  }, [activeSlot, deleteSet, updateSessionExercise, queryClient, sessionId, session_exercise.id, targetSets])

  // Every set keeps its place and shows another face there: waiting, open, done,
  // or being edited. SoftList turns one into the other without a jump.
  const items = slots.map((slot): SoftItem => {
    const place = placeOfSet(slot.setNumber)

    if (slot.kind === 'completed') {
      if (editingLogId === slot.setLogId) {
        return {
          place,
          face: 'edit',
          node: (
            <SetEditCard
              setNumber={slot.setNumber}
              weight={editWeight}
              reps={editReps}
              onWeightChange={setEditWeight}
              onRepsChange={setEditReps}
              onSave={handleSaveEdit}
              onCancel={handleCancelEdit}
              allowWeightLogging={allowWeightLogging}
              weightStep={session_exercise.weight_step}
              weightUnit={weightUnit}
            />
          ),
        }
      }
      return {
        place,
        face: 'done',
        node: (
          <CompletedSetRow
            setNumber={slot.setNumber}
            weight={allowWeightLogging ? slot.weight : null}
            reps={slot.reps}
            allowWeightLogging={allowWeightLogging}
            weightUnit={weightUnit}
            onOpenMenu={handleOpenSetMenu}
          />
        ),
      }
    }

    if (slot.setNumber === firstPendingSetNumber && !editingLogId) {
      return {
        place,
        face: 'open',
        node: (
          <SetLogCard
            setNumber={slot.setNumber}
            weight={typedWeight}
            reps={typedReps}
            onWeightChange={onLogWeightChange}
            onRepsChange={onLogRepsChange}
            onLog={handleLog}
            onStartTimer={handleStartTimer}
            onOpenInfo={() => setInfoOpen(true)}
            infoAttention={banner?.offer != null && !progressionChoice && logged_sets.length === 0}
            defaultWeight={defaultWeight}
            choosesWeight={suggestion == null && previous_sets.length === 0}
            defaultReps={defaultReps}
            weightStep={session_exercise.weight_step}
            allowWeightLogging={allowWeightLogging}
            goalMinReps={minReps}
            goalMaxReps={maxReps}
            roomForLast={previous_sets.length > 0}
            weightBadge={weightBadge}
            previousWeight={slot.previousWeight}
            previousReps={slot.previousReps}
            totalRepsTarget={session_exercise.total_reps_target}
            showTimerButton={!!session_exercise.rest_seconds}
            timerRunning={isRestRunning}
            weightUnit={weightUnit}
            onOpenMenu={
              targetSets > 1 ? () => handleOpenSetMenu(slot.setNumber) : undefined
            }
          />
        ),
      }
    }

    return {
      place,
      face: 'waiting',
      node: (
        <PendingSetRow
          setNumber={slot.setNumber}
          allowWeightLogging={allowWeightLogging}
          weightUnit={weightUnit}
          onOpenMenu={handleOpenSetMenu}
        />
      ),
    }
  })

  if (!editingLogId) {
    items.push({
      place: 'add',
      face: 'add',
      node: (
        <TouchableOpacity
          onPress={handleAddSet}
          disabled={anyLoading}
          activeOpacity={0.75}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: 16,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: withAlpha(colors.primary, 0.314),
            backgroundColor: withAlpha(colors.primary, 0.082),
            opacity: anyLoading ? 0.5 : 1,
          }}
        >
          {updateSessionExercise.isPending ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Plus size={18} color={colors.primary} />
          )}
          <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '700' }}>
            {updateSessionExercise.isPending ? 'Adding...' : 'Add Set'}
          </Text>
        </TouchableOpacity>
      ),
    })
  }

  // Next exercise — tabs are the only other way to move, so the linear
  // case gets a button. Filled once this exercise is done.
  if (!editingLogId && onNext && !isComplete) {
    items.push({
      place: 'next',
      face: 'outline',
      node: (
        <TouchableOpacity
          onPress={onNext}
          activeOpacity={0.75}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: 16,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.borderSubtle,
            backgroundColor: colors.bgSurface,
          }}
        >
          <Text style={{ color: colors.textSecondary, fontSize: 14, fontWeight: '700' }}>Next Exercise</Text>
          <ArrowRight size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      ),
    })
  }
  if (!editingLogId && onNext && isComplete) {
    items.push({
      place: 'next',
      face: 'filled',
      node: (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label="Next Exercise"
            iconRight={<ArrowRight size={BUTTON.md.icon} color={nextColor} />}
            onPress={onNext}
            style={{ flex: 1 }}
          />
          <TouchableOpacity
            onPress={() => setInfoOpen(true)}
            activeOpacity={0.75}
            style={{
              width: 52,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.borderSubtle,
              backgroundColor: colors.bgSurface,
            }}
          >
            <Info size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      ),
    })
  }
  if (!editingLogId && !onNext && isComplete) {
    items.push({
      place: 'next',
      face: 'info',
      node: (
        <TouchableOpacity
          onPress={() => setInfoOpen(true)}
          activeOpacity={0.75}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: 16,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.borderSubtle,
            backgroundColor: colors.bgSurface,
          }}
        >
          <Info size={18} color={colors.textSecondary} />
          <Text style={{ color: colors.textSecondary, fontSize: 14, fontWeight: '700' }}>
            Exercise Info
          </Text>
        </TouchableOpacity>
      ),
    })
  }

  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: colors.bgBase }}
      contentContainerStyle={{ paddingBottom: room + LIST.gap, paddingTop: LIST.top }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      // An iPhone would stop at the end the list has now, while it is still unfolding.
      scrollToOverflowEnabled
      scrollEventThrottle={16}
      onScroll={(e) => {
        scrolledRef.current = e.nativeEvent.contentOffset.y
      }}
    >
      {/* Sets — the progression banner, best set and last session now live in
          the ⓘ sheet (ExerciseInfoSheet), so the scroll holds only the sets. */}
      <View style={{ paddingHorizontal: 20 }}>
        <SoftList items={items} gap={LIST.gap} stepping="open" onMeasured={handleMeasured} />
      </View>

      <ExerciseInfoSheet
        visible={infoOpen}
        onClose={() => setInfoOpen(false)}
        exerciseName={exercise?.name ?? 'Exercise'}
        metaLine={`${targetSets} sets · ${minReps}–${maxReps} reps${session_exercise.rest_seconds ? ` · rest ${session_exercise.rest_seconds}s` : ''}`}
        banner={banner}
        weightUnit={weightUnit}
        onUseWeight={
          progressionChoice || logged_sets.length > 0
            ? undefined
            : (w) => {
                onLogWeightChange(formatWeight(w))
                // Last time's reps were at the heavier weight (buildSlots' rule:
                // a changed load opens at the bottom of the range).
                onLogRepsChange(String(minReps))
                chooseProgression({ kind: 'lowered', weight: w })
                setInfoOpen(false)
              }
        }
        onKeep={
          progressionChoice || logged_sets.length > 0
            ? undefined
            : () => {
                chooseProgression({ kind: 'kept' })
                setInfoOpen(false)
              }
        }
        best={exerciseDetail.best_set}
        weighted={allowWeightLogging}
        previousSets={previous_sets}
        minReps={minReps}
        maxReps={maxReps}
        progressionMode={progressionMode}
        totalRepsTarget={session_exercise.total_reps_target}
      />

      <SetOptionsMenu
        visible={setMenuSetNumber != null}
        onClose={() => setSetMenuSetNumber(null)}
        onEditSet={handleEditFromMenu}
        onRemoveSet={handleRemoveFromMenu}
        canEdit={!!canEditSet}
        canRemove={!!canRemoveSet}
        isRemoveLoading={deleteSet.isPending || updateSessionExercise.isPending}
      />
    </ScrollView>
  )
}
