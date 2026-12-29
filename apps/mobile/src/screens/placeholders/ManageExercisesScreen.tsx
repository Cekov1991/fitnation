import { useState, useMemo, useEffect, useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import { Plus } from 'lucide-react-native'
import {
  useTemplate,
  useRemoveTemplateExercise,
  useReorderTemplateExercises,
  useUpdateTemplateExercise,
  useWeightUnit,
  formatRepRange,
  planRowWeight,
  formatWeight,
  estimateWorkoutDuration,
} from '@fit-nation/shared'
import { useWorkoutAlreadyHere } from '../../hooks/useAlreadyHere'
import { useStartWorkout } from '../../hooks/useStartWorkout'
import type { TemplateExercise } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { SCREEN, STACK_GAP } from '../../constants/layout'
import { EditTargetsSheet, type ExerciseTargets } from '../../components/exercises/EditTargetsSheet'
import { exerciseActions } from '../../components/exercises/exerciseActions'
import { EXERCISE_ROW } from '../../components/exercises/ExerciseRow'
import { ExerciseRestingRow, ExerciseSwipeRow, SWIPE_ROW_GAP, type OpenRows } from '../../components/exercises/ExerciseSwipeRow'
import { ActionSheet } from '../../components/ui/ActionSheet'
import { Button, BUTTON } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { OnceArrived } from '../../components/ui/OnceArrived'
import { Page } from '../../components/ui/Page'
import { PageFooter } from '../../components/ui/PageFooter'
import { PageTitle, ScreenBar } from '../../components/ui/ScreenHeader'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { SortableList } from '../../components/ui/SortableList'
import { workoutMetaLine } from '../../lib/programOverview'
import { showToast } from '../../lib/toast'
import type { AppScreenProps } from '../../navigation/types'

interface ExerciseItem {
  id: string
  pivotId: number
  exerciseId: number
  name: string
  sets: number
  reps: string
  minReps: number
  maxReps: number
  /** Null when the plan has no weight to show for it (planRowWeight). */
  weight: number | null
  imageUrl: string | null
  muscleGroupId: string | null
}

type Props = AppScreenProps<'ManageExercises'>

export function ManageExercisesScreen({ route, navigation }: Props) {
  const { templateId } = route.params
  const { colors } = useTheme()
  const { data: loaded, isError, refetch } = useTemplate(templateId)
  const known = useWorkoutAlreadyHere(templateId)
  const template = loaded ?? known
  const removeExercise = useRemoveTemplateExercise()
  const reorderExercises = useReorderTemplateExercises()
  const updateExercise = useUpdateTemplateExercise()
  const startSession = useStartWorkout()
  const isDraggingRef = useRef(false)
  const pendingOrderRef = useRef<ExerciseItem[] | null>(null)
  const openRows = useRef<OpenRows>(new Map())

  const weightUnit = useWeightUnit()
  // A plan the app made has no weights to edit: the workout works them out from what they lift.
  const hasOwnWeights = !template?.plan?.is_auto_generated
  const [menuItem, setMenuItem] = useState<ExerciseItem | null>(null)
  const [editingItem, setEditingItem] = useState<ExerciseItem | null>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const [removeItem, setRemoveItem] = useState<ExerciseItem | null>(null)

  const exercisesFromTemplate = useMemo<ExerciseItem[]>(() => {
    if (!template?.exercises) return []
    return template.exercises.map((ex: TemplateExercise) => ({
      id: `pivot-${ex.pivot.id}`,
      pivotId: ex.pivot.id,
      exerciseId: ex.id,
      name: ex.name,
      sets: ex.pivot.target_sets ?? 0,
      reps: formatRepRange(ex.pivot.min_target_reps ?? 0, ex.pivot.max_target_reps ?? 0),
      minReps: ex.pivot.min_target_reps ?? 0,
      maxReps: ex.pivot.max_target_reps ?? 0,
      weight: planRowWeight(ex.pivot, template.plan),
      imageUrl: ex.image,
      muscleGroupId: ex.muscle_groups?.find(m => m.is_primary)?.id.toString() ?? null,
    }))
  }, [template])

  // Null until the first look at them: an empty list would say "no exercises" for a moment.
  const [ordered, setExercises] = useState<ExerciseItem[] | null>(null)
  const exercises = ordered ?? exercisesFromTemplate

  useEffect(() => {
    if (!isDraggingRef.current) {
      setExercises(exercisesFromTemplate)
    }
  }, [exercisesFromTemplate])

  function handleSwapExercise(item: ExerciseItem) {
    navigation.navigate('ExercisePicker', {
      templateId,
      swapPivotId: item.pivotId,
      swapMuscleGroupId: item.muscleGroupId ?? undefined,
      swapping: { exerciseId: item.exerciseId, inWorkout: exercises.map((ex) => ex.exerciseId) },
    })
  }

  async function handleDragEnd(data: ExerciseItem[]) {
    isDraggingRef.current = false
    // Dropped back into its own slot: the list hands back the same array.
    if (data === exercises) return
    setExercises(data)
    const pivotIds = data.map((ex) => ex.pivotId)
    try {
      await reorderExercises.mutateAsync({ templateId, order: pivotIds })
    } catch {
      setExercises(exercisesFromTemplate)
    }
  }

  async function performRemove() {
    if (!removeItem) return
    try {
      await removeExercise.mutateAsync({ templateId, pivotId: removeItem.pivotId })
    } catch (e: any) {
      showToast(e?.message || 'Failed to remove exercise', 'error')
    }
  }

  async function swipeRemove(item: ExerciseItem) {
    try {
      await removeExercise.mutateAsync({ templateId, pivotId: item.pivotId })
    } catch (e: any) {
      showToast(e?.message || 'Failed to remove exercise', 'error')
    }
  }

  function openEdit(item: ExerciseItem) {
    setEditError(null)
    setEditingItem(item)
  }

  async function handleSaveEdit({ sets, minReps, maxReps, weight }: ExerciseTargets) {
    if (!editingItem) return
    setEditError(null)
    try {
      await updateExercise.mutateAsync({
        templateId,
        pivotId: editingItem.pivotId,
        data: {
          target_sets: sets,
          min_target_reps: minReps,
          max_target_reps: maxReps,
          ...(hasOwnWeights && { target_weight: weight ?? 0 }),
        },
      })
      setEditingItem(null)
    } catch (e: any) {
      setEditError(e?.message || 'Failed to update exercise')
    }
  }

  async function handleStartWorkout() {
    try {
      const response = await startSession.mutateAsync(templateId)
      const session = (response as any)?.data?.session || (response as any)?.data
      if (session?.id) {
        if (!session.performed_at) {
          navigation.navigate('WorkoutPreview', { sessionId: String(session.id) })
        } else {
          navigation.navigate('WorkoutSession', { sessionId: String(session.id) })
        }
      }
    } catch (e: any) {
      showToast(e?.message || 'Failed to start workout', 'error')
    }
  }

  const openExercise = (item: ExerciseItem) => navigation.navigate('ExerciseDetail', { exerciseName: item.name })
  const templateExercises = template?.exercises ?? []

  const metaOf = (item: ExerciseItem) =>
    `${item.sets} sets × ${item.reps} reps${item.weight != null ? ` × ${formatWeight(item.weight)} ${weightUnit}` : ''}`

  const head = (
    <PageTitle
      title={template?.name || 'Manage Exercises'}
      subtitle={exercises.length > 0 ? workoutMetaLine(templateExercises.length, estimateWorkoutDuration(templateExercises)) : undefined}
    />
  )
  const foot = (
    <Button
      variant="plain"
      label="Add Exercise"
      icon={<Plus size={BUTTON.md.icon} color={colors.primary} />}
      onPress={() => navigation.navigate('ExercisePicker', { templateId })}
      style={styles.add}
    />
  )
  const empty = <EmptyState variant="inline" title="This workout has no exercises" description="Tap the button below to add some." />

  return (
    <Page>
      <View style={styles.bar}>
        <ScreenBar onBack={() => navigation.goBack()} />
      </View>

      {!template && !isError ? (
        <View style={[styles.content, styles.loading]}>
          <SkeletonBox height={60} />
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBox key={i} height={EXERCISE_ROW.thumb} />
          ))}
        </View>
      ) : !template ? (
        <ErrorState what="the exercises" onRetry={() => refetch()} />
      ) : (
        // The rows that can be moved are heavy: until the page stands still, plain ones are in their place.
        <OnceArrived
          alike
          style={styles.fill}
          waiting={
            <View style={styles.content}>
              {head}
              {exercises.length === 0 && empty}
              <View style={styles.resting}>
                {exercises.map((item) => (
                  <ExerciseRestingRow key={item.id} name={item.name} image={item.imageUrl} meta={metaOf(item)} />
                ))}
              </View>
              {foot}
            </View>
          }
        >
          <SortableList
            style={styles.fill}
            data={exercises}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <ExerciseSwipeRow
                id={item.id}
                rows={openRows.current}
                name={item.name}
                image={item.imageUrl}
                meta={metaOf(item)}
                onOpenMenu={() => setMenuItem(item)}
                onOpenExercise={() => openExercise(item)}
                onSwap={() => handleSwapExercise(item)}
                onEdit={() => openEdit(item)}
                onRemove={() => swipeRemove(item)}
              />
            )}
            rowGap={SWIPE_ROW_GAP}
            onDragStart={() => {
              isDraggingRef.current = true
              openRows.current.forEach((row) => row.close())
            }}
            onDragEnd={handleDragEnd}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={head}
            ListFooterComponent={foot}
            ListEmptyComponent={empty}
          />
        </OnceArrived>
      )}

      <PageFooter>
        <Button
          label={startSession.isPending ? 'Starting...' : 'Start Workout'}
          loading={startSession.isPending}
          disabled={startSession.isPending}
          onPress={handleStartWorkout}
        />
      </PageFooter>

      <ActionSheet
        visible={!!menuItem}
        onClose={() => setMenuItem(null)}
        title={menuItem?.name}
        actions={
          menuItem
            ? exerciseActions({
                onView: () => openExercise(menuItem),
                onEdit: () => openEdit(menuItem),
                onSwap: () => handleSwapExercise(menuItem),
                onRemove: () => setRemoveItem(menuItem),
              })
            : []
        }
      />

      <EditTargetsSheet
        visible={!!editingItem}
        name={editingItem?.name ?? ''}
        targets={editingItem ?? NO_TARGETS}
        weightUnit={hasOwnWeights ? weightUnit : undefined}
        saving={updateExercise.isPending}
        error={editError}
        onSave={handleSaveEdit}
        onClose={() => setEditingItem(null)}
      />

      <ConfirmDialog
        visible={!!removeItem}
        onClose={() => setRemoveItem(null)}
        title="Remove Exercise"
        message={removeItem ? `Remove "${removeItem.name}" from this workout?` : ''}
        confirmLabel="Remove"
        destructive
        onConfirm={performRemove}
      />
    </Page>
  )
}

const NO_TARGETS: ExerciseTargets = { sets: 0, minReps: 0, maxReps: 0 }

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { paddingHorizontal: SCREEN.paddingX },
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  loading: { gap: STACK_GAP, paddingTop: 16 },
  resting: { gap: SWIPE_ROW_GAP },
  add: { marginTop: 6 },
})
