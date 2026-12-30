import { useState, useRef } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Plus, RefreshCw, X } from 'lucide-react-native'
import {
  useSession,
  useConfirmDraftSession,
  useRegenerateDraftSession,
  useCancelSession,
  useRemoveSessionExercise,
  useUpdateSessionExercise,
  useReorderSessionExercises,
  useWeightUnit,
  suggestedWeight,
  targetLabels,
  formatWeight,
} from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { isComing, rowKey } from '../../lib/comingExercise'
import { showToast } from '../../lib/toast'
import { SCREEN, STACK_GAP } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { EditTargetsSheet, type ExerciseTargets } from '../../components/exercises/EditTargetsSheet'
import { exerciseActions } from '../../components/exercises/exerciseActions'
import { ExerciseSwipeRow, SWIPE_ROW_GAP, type OpenRows } from '../../components/exercises/ExerciseSwipeRow'
import { ActionSheet } from '../../components/ui/ActionSheet'
import { Button, BUTTON, useButtonContentColor } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { ErrorState } from '../../components/ui/ErrorState'
import { Page } from '../../components/ui/Page'
import { PageFooter } from '../../components/ui/PageFooter'
import { ScreenHeader } from '../../components/ui/ScreenHeader'
import { SectionLabel } from '../../components/ui/SectionLabel'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { SortableList } from '../../components/ui/SortableList'
import type { AppScreenProps } from '../../navigation/types'
import type { SessionExerciseDetail, RegenerateWorkoutInput } from '@fit-nation/shared'

type Props = AppScreenProps<'WorkoutPreview'>

export function WorkoutPreviewScreen({ route, navigation }: Props) {
  const { sessionId, generationParams } = route.params
  const { colors } = useTheme()
  const numericSessionId = Number(sessionId)
  const weightUnit = useWeightUnit()
  const secondaryContent = useButtonContentColor('secondary')
  const destructiveContent = useButtonContentColor('destructive')

  const { data: draftSession, isLoading, refetch } = useSession(numericSessionId)
  const confirmDraft = useConfirmDraftSession()
  const regenerateDraft = useRegenerateDraftSession()
  const cancelSession = useCancelSession()
  const removeExercise = useRemoveSessionExercise()
  const updateExercise = useUpdateSessionExercise()
  const reorderExercises = useReorderSessionExercises()

  const isDraggingRef = useRef(false)
  const openRows = useRef<OpenRows>(new Map())

  const exercisesFromSession: SessionExerciseDetail[] = (draftSession as any)?.exercises ?? []
  // Null until the first look at them: an empty list would say "no exercises" for a moment.
  const [ordered, setOrderedExercises] = useState<SessionExerciseDetail[] | null>(null)
  const orderedExercises = ordered ?? exercisesFromSession

  // While drawing, not in an effect: that would draw all rows twice, and a new one would come late.
  const [seen, setSeen] = useState(draftSession)
  if (seen !== draftSession) {
    setSeen(draftSession)
    if (!isDraggingRef.current) setOrderedExercises(exercisesFromSession)
  }

  async function handleDragEnd(data: SessionExerciseDetail[]) {
    isDraggingRef.current = false
    // Dropped back into its own slot: the list hands back the same array.
    if (data === orderedExercises) return
    setOrderedExercises(data)
    const exerciseIds = data.map(e => e.session_exercise.id).filter(id => !isComing(id))
    try {
      await reorderExercises.mutateAsync({ sessionId: numericSessionId, exerciseIds })
    } catch {
      // user-feedback: the list snapping back to the server order is the
      // message; a toast on top of it would say the same thing twice.
      setOrderedExercises(exercisesFromSession)
    }
  }

  const [selectedExercise, setSelectedExercise] = useState<SessionExerciseDetail | null>(null)
  const [menuExercise, setMenuExercise] = useState<SessionExerciseDetail | null>(null)
  const [cancelVisible, setCancelVisible] = useState(false)
  // Shown inside the edit sheet rather than as a toast: the sheet is a native
  // Modal, and a toast raised underneath one is invisible.
  const [editError, setEditError] = useState<string | null>(null)

  const handleConfirm = async () => {
    try {
      await confirmDraft.mutateAsync(numericSessionId)
      navigation.replace('WorkoutSession', { sessionId })
    } catch (error) {
      console.error('Failed to confirm workout:', error)
      showToast("Couldn't start the workout.", 'error')
    }
  }

  const handleRegenerate = async () => {
    try {
      const response = await regenerateDraft.mutateAsync({
        sessionId: numericSessionId,
        data: (generationParams as RegenerateWorkoutInput | undefined) ?? {},
      })
      const newSessionId = response.data?.id
      if (newSessionId) {
        navigation.replace('WorkoutPreview', {
          sessionId: newSessionId.toString(),
          generationParams,
        })
      }
    } catch (error) {
      console.error('Failed to regenerate:', error)
      showToast("Couldn't generate a new workout.", 'error')
    }
  }

  const handleCancel = () => {
    setCancelVisible(true)
  }

  const performCancel = async () => {
    try {
      await cancelSession.mutateAsync(numericSessionId)
      navigation.goBack()
    } catch (error) {
      console.error('Failed to cancel session:', error)
      showToast("Couldn't cancel the workout.", 'error')
    }
  }

  const openEdit = (exerciseDetail: SessionExerciseDetail) => {
    setEditError(null)
    setSelectedExercise(exerciseDetail)
  }

  const openSwap = ({ session_exercise: se }: SessionExerciseDetail) =>
    navigation.navigate('WorkoutPreviewExercisePicker', {
      sessionId,
      swapExerciseId: se.id,
      swapMuscleGroupId: se.exercise?.muscle_groups?.find(m => m.is_primary)?.id.toString(),
      swapping: {
        exerciseId: se.exercise_id,
        inWorkout: orderedExercises.map(row => row.session_exercise.exercise_id),
      },
    })

  const openExercise = ({ session_exercise: se }: SessionExerciseDetail) =>
    se.exercise && navigation.navigate('ExerciseDetail', { exerciseName: se.exercise.name })

  const handleSwipeRemove = async (exerciseDetail: SessionExerciseDetail) => {
    try {
      await removeExercise.mutateAsync({
        sessionId: numericSessionId,
        exerciseId: exerciseDetail.session_exercise.id,
      })
    } catch (error) {
      console.error('Failed to remove exercise:', error)
      showToast("Couldn't remove that exercise.", 'error')
    }
  }

  const handleSaveEdit = async ({ sets, minReps, maxReps }: ExerciseTargets) => {
    if (!selectedExercise) return
    setEditError(null)
    try {
      await updateExercise.mutateAsync({
        sessionId: numericSessionId,
        exerciseId: selectedExercise.session_exercise.id,
        data: {
          target_sets: sets,
          min_target_reps: minReps,
          max_target_reps: maxReps,
        },
      })
      setSelectedExercise(null)
    } catch (error) {
      console.error('Failed to update exercise:', error)
      // Deliberately leaves the sheet open: the targets the user just typed are
      // only held in the sheet's state, so closing on a network blip would
      // make them retype the lot. The error goes in the sheet beside them.
      setEditError("Couldn't update the exercise.")
    }
  }

  if (isLoading) {
    return (
      <Page>
        <View style={[styles.content, styles.loading]}>
          <SkeletonBox height={60} />
          <SkeletonBox height={56} />
          <SkeletonBox height={56} />
          <SkeletonBox height={56} />
        </View>
      </Page>
    )
  }

  if (!draftSession) {
    return (
      <Page>
        <ErrorState what="your workout" onRetry={() => refetch()} />
        <PageFooter>
          <Button label="Go Back" variant="secondary" onPress={() => navigation.goBack()} />
        </PageFooter>
      </Page>
    )
  }

  const editing = selectedExercise?.session_exercise

  return (
    <Page>
      <SortableList
        style={styles.fill}
        data={orderedExercises}
        keyExtractor={(item) => rowKey('session', item.session_exercise.id)}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        rowGap={SWIPE_ROW_GAP}
        onDragStart={() => {
          isDraggingRef.current = true
          openRows.current.forEach((row) => row.close())
        }}
        onDragEnd={handleDragEnd}
        ListHeaderComponent={
          <>
            <ScreenHeader title="Preview Workout" subtitle="Review and adjust your Fit Nation's Engine workout" />
            {(draftSession as any).rationale && (
              <Text style={[styles.rationale, { color: colors.textPrimary }]}>{(draftSession as any).rationale}</Text>
            )}
            <SectionLabel>{`Exercises (${orderedExercises.length})`}</SectionLabel>
          </>
        }
        ListFooterComponent={
          <>
            <Button
              variant="plain"
              label="Add Exercise"
              icon={<Plus size={BUTTON.md.icon} color={colors.primary} />}
              onPress={() => navigation.navigate('WorkoutPreviewExercisePicker', { sessionId })}
              style={styles.add}
            />
            <View style={styles.others}>
              <Button
                label="Regenerate"
                variant="secondary"
                icon={<RefreshCw size={BUTTON.md.icon} color={secondaryContent} />}
                loading={regenerateDraft.isPending}
                onPress={handleRegenerate}
              />
              <Button
                label="Cancel Workout"
                variant="destructive"
                icon={<X size={BUTTON.md.icon} color={destructiveContent} />}
                loading={cancelSession.isPending}
                onPress={handleCancel}
              />
            </View>
          </>
        }
        renderItem={({ item: exerciseDetail }) => {
          const se = exerciseDetail.session_exercise
          if (!se.exercise) return null
          const labels = targetLabels(exerciseDetail)
          const weight = suggestedWeight(exerciseDetail)
          return (
            <ExerciseSwipeRow
              id={rowKey('session', se.id)}
              isComing={isComing(se.id)}
              rows={openRows.current}
              name={se.exercise.name}
              image={se.exercise.image}
              meta={`${labels.sets}${labels.perSet ? ' × ' : ' · '}${labels.reps}${weight ? ` × ${formatWeight(weight)} ${weightUnit}` : ''}`}
              onOpenMenu={() => setMenuExercise(exerciseDetail)}
              onOpenExercise={() => openExercise(exerciseDetail)}
              onSwap={() => openSwap(exerciseDetail)}
              onEdit={() => openEdit(exerciseDetail)}
              onRemove={() => handleSwipeRemove(exerciseDetail)}
            />
          )
        }}
      />

      <PageFooter>
        <Button label="Start Workout" loading={confirmDraft.isPending} onPress={handleConfirm} />
      </PageFooter>

      <ActionSheet
        visible={!!menuExercise}
        onClose={() => setMenuExercise(null)}
        title={menuExercise?.session_exercise.exercise?.name}
        actions={
          menuExercise
            ? exerciseActions({
                onView: () => openExercise(menuExercise),
                onEdit: () => openEdit(menuExercise),
                onSwap: () => openSwap(menuExercise),
                onRemove: () => handleSwipeRemove(menuExercise),
              })
            : []
        }
      />

      <EditTargetsSheet
        visible={!!editing}
        name={editing?.exercise?.name ?? ''}
        targets={{ sets: editing?.target_sets ?? 3, minReps: editing?.min_target_reps ?? 8, maxReps: editing?.max_target_reps ?? 12 }}
        saving={updateExercise.isPending}
        error={editError}
        onSave={handleSaveEdit}
        onClose={() => setSelectedExercise(null)}
      />

      <ConfirmDialog
        visible={cancelVisible}
        onClose={() => setCancelVisible(false)}
        title="Cancel Workout"
        message="Are you sure you want to cancel this workout?"
        confirmLabel="Cancel Workout"
        cancelLabel="Keep it"
        destructive
        onConfirm={performCancel}
      />
    </Page>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  loading: { gap: STACK_GAP, paddingTop: SCREEN.paddingTop },
  rationale: { ...TYPE.body, marginBottom: 20 },
  add: { marginTop: 6 },
  others: { gap: STACK_GAP, marginTop: 14 },
})
