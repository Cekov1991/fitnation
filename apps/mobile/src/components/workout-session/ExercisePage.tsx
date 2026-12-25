import { useState, useCallback, useMemo, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import * as Haptics from 'expo-haptics'
import { ArrowRight, ArrowUpDown, Info, Plus } from 'lucide-react-native'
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
import { useTheme } from '../../context/ThemeContext'
import { BUTTON, Button, useButtonContentColor } from '../ui/Button'
import { CompletedSetRow, PendingSetRow } from './SetRow'
import { SetLogCard } from './SetLogCard'
import { SetEditCard } from './SetEditCard'
import { progressionCopy } from './progressionCopy'
import { draftWeight } from './draftWeight'
import { weightBadgeFor } from './setLogHints'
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

interface ExercisePageProps {
  exerciseDetail: SessionExerciseDetail
  sessionId: number
  /** Draft set input, owned by the screen so it survives an exercise switch. */
  logWeight: string
  logReps: string
  onLogWeightChange: (v: string) => void
  onLogRepsChange: (v: string) => void
  /** The rest timer lives above this page so it outlives an exercise switch. */
  isRestRunning: boolean
  onStartRest: (seconds: number) => void
  onNext?: () => void
  /** Opens the picker for this exercise. */
  onSwap?: () => void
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
  onSwap,
}: ExercisePageProps) {
  const { colors } = useTheme()
  const swapColor = useButtonContentColor('secondary')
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

  const banner = useMemo(
    () =>
      progressionCopy({
        status: progressionStatus,
        progressionMode,
        weighted: allowWeightLogging,
        weightUnit,
        targetWeight: suggestedWeight(session_exercise),
        weightStep: session_exercise.weight_step,
        loweredWeight: session_exercise.target_weight_lowered,
        maxTargetReps: maxReps,
        totalRepsPrevious: session_exercise.total_reps_previous,
        totalRepsTarget: session_exercise.total_reps_target,
        previousWeight: previous_sets[0]?.weight ?? null,
      }),
    [progressionStatus, progressionMode, allowWeightLogging, weightUnit, session_exercise, maxReps, previous_sets]
  )
  const weightBadge = weightBadgeFor({
    allowWeightLogging,
    loggedSets: logged_sets.length,
    lowered: loweredWeight != null,
    status: progressionStatus,
    suggestedWeight: defaultWeight,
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

  const handleLog = useCallback(async () => {
    if (firstPendingSetNumber == null) return
    const reps = parseInt(logReps || '', 10)
    const weight = allowWeightLogging ? draftWeight(logWeight, defaultWeight) : 0
    const repsToLog = isNaN(reps) || reps <= 0 ? defaultReps : reps
    if (weight == null || repsToLog <= 0) return

    // useLogSet puts the row on screen in onMutate, so everything that belongs
    // to "the set is logged" fires here rather than after the round trip —
    // waiting would leave the haptic and the rest timer trailing the row the
    // user is already looking at. Undone below if the log fails.
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    onLogWeightChange('')
    onLogRepsChange('')
    if (session_exercise.rest_seconds && session_exercise.rest_seconds > 0) {
      onStartRest(session_exercise.rest_seconds)
    }

    try {
      await logSet.mutateAsync({
        sessionId,
        data: {
          workout_session_exercise_id: session_exercise.id,
          exercise_id: session_exercise.exercise_id,
          set_number: firstPendingSetNumber,
          weight,
          reps: repsToLog,
          rest_seconds: session_exercise.rest_seconds ?? undefined,
        },
      })
    } catch (err) {
      console.error('Log set failed:', err)
      // The row has just rolled back out of the list, so hand the typed values
      // back rather than making the user retype them.
      onLogWeightChange(logWeight)
      onLogRepsChange(logReps)
      showToast("Couldn't save that set. Check your connection and try again.", 'error')
    }
  }, [
    firstPendingSetNumber,
    logReps,
    logWeight,
    allowWeightLogging,
    defaultWeight,
    defaultReps,
    logSet,
    sessionId,
    session_exercise,
    onLogWeightChange,
    onLogRepsChange,
    onStartRest,
  ])

  const handleStartTimer = () => {
    if (session_exercise.rest_seconds && session_exercise.rest_seconds > 0) {
      onStartRest(session_exercise.rest_seconds)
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

  const handleOpenSetMenu = (setNumber: number) => {
    setSetMenuSetNumber(setNumber)
  }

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

  const content = (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bgBase }}
      contentContainerStyle={{ paddingBottom: 40, paddingTop: 8 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Sets — the progression banner, best set and last session now live in
          the ⓘ sheet (ExerciseInfoSheet), so the scroll holds only the sets. */}
      <View style={{ paddingHorizontal: 20, marginTop: 20, gap: 10 }}>
        {slots.map(slot => {
          if (slot.kind === 'completed') {
            if (editingLogId === slot.setLogId) {
              return (
                <SetEditCard
                  key={`edit-${slot.setLogId}`}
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
              )
            }
            return (
              <CompletedSetRow
                key={`done-${slot.setNumber}`}
                setNumber={slot.setNumber}
                weight={allowWeightLogging ? slot.weight : null}
                reps={slot.reps}
                allowWeightLogging={allowWeightLogging}
                weightUnit={weightUnit}
                onOpenMenu={() => handleOpenSetMenu(slot.setNumber)}
              />
            )
          }

          // Pending slot
          if (slot.setNumber === firstPendingSetNumber && !editingLogId) {
            return (
              <SetLogCard
                key={`log-${slot.setNumber}`}
                setNumber={slot.setNumber}
                weight={logWeight}
                reps={logReps}
                onWeightChange={onLogWeightChange}
                onRepsChange={onLogRepsChange}
                onLog={handleLog}
                onStartTimer={handleStartTimer}
                onOpenInfo={() => setInfoOpen(true)}
                infoAttention={banner?.offer != null && !progressionChoice && logged_sets.length === 0}
                defaultWeight={defaultWeight}
                defaultReps={defaultReps}
                weightStep={session_exercise.weight_step}
                allowWeightLogging={allowWeightLogging}
                goalMinReps={minReps}
                goalMaxReps={maxReps}
                weightBadge={weightBadge}
                previousWeight={slot.previousWeight}
                previousReps={slot.previousReps}
                totalRepsTarget={session_exercise.total_reps_target}
                showTimerButton={!isRestRunning && !!session_exercise.rest_seconds}
                weightUnit={weightUnit}
                onOpenMenu={
                  targetSets > 1 ? () => handleOpenSetMenu(slot.setNumber) : undefined
                }
              />
            )
          }

          return (
            <PendingSetRow
              key={`pending-${slot.setNumber}`}
              setNumber={slot.setNumber}
              allowWeightLogging={allowWeightLogging}
              weightUnit={weightUnit}
              onOpenMenu={() => handleOpenSetMenu(slot.setNumber)}
            />
          )
        })}

        {/* Add set, and a swap while there is nothing to lose: the station is
            taken, or this is not an exercise they can do. Once a set is logged
            the swap stays in the tab's ⋯ menu, which says what it removes. */}
        {!editingLogId && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              onPress={handleAddSet}
              disabled={anyLoading}
              activeOpacity={0.75}
              style={{
                flex: 1,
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
            {onSwap && logged_sets.length === 0 && (
              <Button
                label="Swap Exercise"
                variant="secondary"
                size="sm"
                icon={<ArrowUpDown size={BUTTON.sm.icon} color={swapColor} />}
                onPress={onSwap}
                style={{ flex: 1, justifyContent: 'center' }}
              />
            )}
          </View>
        )}

        {/* Next exercise — tabs are the only other way to move, so the linear
            case gets a button. Filled once this exercise is done. */}
        {!editingLogId && (onNext || isComplete) && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {onNext && isComplete && (
              <Button
                label="Next Exercise"
                iconRight={<ArrowRight size={BUTTON.md.icon} color={nextColor} />}
                onPress={onNext}
                style={{ flex: 1 }}
              />
            )}
            {onNext && !isComplete && (
              <TouchableOpacity
                onPress={onNext}
                activeOpacity={0.75}
                style={{
                  flex: 1,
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
            )}
            {isComplete && onNext && (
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
            )}
            {isComplete && !onNext && (
              <TouchableOpacity
                onPress={() => setInfoOpen(true)}
                activeOpacity={0.75}
                style={{
                  flex: 1,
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
            )}
          </View>
        )}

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

  // keyboard-controller's KAV on both platforms, deliberately: 341b495 replaced
  // the old `Platform.OS === 'ios' ? KAV : content` split because edge-to-edge
  // (app.json `edgeToEdgeEnabled`) stops adjustResize from resizing the window,
  // so Android has nothing insetting the ScrollView without it.
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      {content}
    </KeyboardAvoidingView>
  )
}
