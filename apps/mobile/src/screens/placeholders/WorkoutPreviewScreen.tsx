import { useState, useRef, type ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { usePreventRemove } from '@react-navigation/native'
import { Plus, RefreshCw } from 'lucide-react-native'
import {
  useSession,
  useRegenerateDraftSession,
  useWeightUnit,
  suggestedWeight,
  targetLabels,
  formatWeight,
} from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { useCancelWorkout } from '../../hooks/useCancelWorkout'
import { useSessionRows } from '../../hooks/useWorkoutRows'
import { isComing, rowKey } from '../../lib/comingExercise'
import { showToast } from '../../lib/toast'
import { SCREEN, STACK_GAP } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { EditTargetsSheet, type ExerciseTargets } from '../../components/exercises/EditTargetsSheet'
import { exerciseActions } from '../../components/exercises/exerciseActions'
import { ExerciseSwipeRow, SWIPE_ROW_GAP, type OpenRows } from '../../components/exercises/ExerciseSwipeRow'
import { ActionSheet } from '../../components/ui/ActionSheet'
import { Key } from '../../components/ui/Big'
import { Button, BUTTON } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { ErrorState } from '../../components/ui/ErrorState'
import { Page } from '../../components/ui/Page'
import { PageFooter } from '../../components/ui/PageFooter'
import { PageTitle, ScreenBar } from '../../components/ui/ScreenHeader'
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

  const { data: draftSession, isLoading, refetch } = useSession(numericSessionId)
  const regenerateDraft = useRegenerateDraftSession()
  const cancelWorkout = useCancelWorkout()
  const rows = useSessionRows(numericSessionId)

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

  function handleDragEnd(data: SessionExerciseDetail[]) {
    isDraggingRef.current = false
    // Dropped back into its own slot: the list hands back the same array.
    if (data === orderedExercises) return
    setOrderedExercises(data)
    void rows.reorder(data.filter(row => !isComing(row)).map(row => row.session_exercise.id))
  }

  const [selectedExercise, setSelectedExercise] = useState<SessionExerciseDetail | null>(null)
  const [menuExercise, setMenuExercise] = useState<SessionExerciseDetail | null>(null)
  const [cancelVisible, setCancelVisible] = useState(false)

  // Leaving throws the workout away, so every way back asks first: the button,
  // Android's own and the swipe. Not the ways on: the workout, or another one.
  const isCleanExitRef = useRef(false)
  usePreventRemove(!!draftSession, ({ data }) => {
    if (isCleanExitRef.current) {
      navigation.dispatch(data.action)
      return
    }
    setCancelVisible(true)
  })

  // The workout's page comes up with the tap, and asks the server itself.
  const handleConfirm = () => {
    isCleanExitRef.current = true
    navigation.replace('WorkoutSession', { sessionId, draft: { generationParams } })
  }

  const handleRegenerate = async () => {
    try {
      const response = await regenerateDraft.mutateAsync({
        sessionId: numericSessionId,
        data: (generationParams as RegenerateWorkoutInput | undefined) ?? {},
      })
      const newSessionId = response.data?.id
      if (newSessionId) {
        isCleanExitRef.current = true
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

  const performCancel = () => {
    isCleanExitRef.current = true
    navigation.goBack()
    void cancelWorkout(numericSessionId)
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

  const remove = ({ session_exercise: se }: SessionExerciseDetail) =>
    void rows.remove(se.id, se.exercise?.name ?? 'the exercise')

  const bar = (right?: ReactNode) => (
    <View style={styles.bar}>
      <ScreenBar onBack={() => navigation.goBack()} right={right} />
    </View>
  )

  if (isLoading) {
    return (
      <Page>
        {bar()}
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
      {bar(
        <Button
          variant="plain"
          label="Regenerate"
          icon={<RefreshCw size={18} color={colors.primary} />}
          loading={regenerateDraft.isPending}
          onPress={handleRegenerate}
          style={styles.regenerate}
        />,
      )}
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
            <PageTitle
              title={
                <>
                  Preview <Key>Workout</Key>
                </>
              }
              subtitle="Review and adjust your Fit Nation's Engine workout"
            />
            {(draftSession as any).rationale && (
              <Text style={[styles.rationale, { color: colors.textPrimary }]}>{(draftSession as any).rationale}</Text>
            )}
          </>
        }
        ListFooterComponent={
          <Button
            variant="plain"
            label="Add Exercise"
            icon={<Plus size={BUTTON.md.icon} color={colors.primary} />}
            onPress={() => navigation.navigate('WorkoutPreviewExercisePicker', { sessionId })}
            style={styles.add}
          />
        }
        renderItem={({ item: exerciseDetail }) => {
          const se = exerciseDetail.session_exercise
          if (!se.exercise) return null
          const labels = targetLabels(exerciseDetail)
          const weight = suggestedWeight(exerciseDetail)
          return (
            <ExerciseSwipeRow
              id={rowKey('session', se.id)}
              isComing={isComing(exerciseDetail)}
              rows={openRows.current}
              name={se.exercise.name}
              image={se.exercise.image}
              meta={`${labels.sets}${labels.perSet ? ' × ' : ' · '}${labels.reps}${weight ? ` × ${formatWeight(weight)} ${weightUnit}` : ''}`}
              onOpenMenu={() => setMenuExercise(exerciseDetail)}
              onOpenExercise={() => openExercise(exerciseDetail)}
              onSwap={() => openSwap(exerciseDetail)}
              onEdit={() => setSelectedExercise(exerciseDetail)}
              onRemove={() => remove(exerciseDetail)}
            />
          )
        }}
      />

      <PageFooter>
        <Button label="Start Workout" onPress={handleConfirm} />
      </PageFooter>

      <ActionSheet
        visible={!!menuExercise}
        onClose={() => setMenuExercise(null)}
        title={menuExercise?.session_exercise.exercise?.name}
        actions={
          menuExercise
            ? exerciseActions({
                onView: () => openExercise(menuExercise),
                onEdit: () => setSelectedExercise(menuExercise),
                onSwap: () => openSwap(menuExercise),
                onRemove: () => remove(menuExercise),
              })
            : []
        }
      />

      <EditTargetsSheet
        visible={!!editing}
        name={editing?.exercise?.name ?? ''}
        targets={{ sets: editing?.target_sets ?? 3, minReps: editing?.min_target_reps ?? 8, maxReps: editing?.max_target_reps ?? 12 }}
        onSave={(targets) => editing && void rows.edit(editing.id, editing.exercise?.name ?? 'the exercise', targets)}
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
        leavesPage
        onConfirm={performCancel}
      />
    </Page>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { paddingHorizontal: SCREEN.paddingX },
  // In line with the round button across from it
  regenerate: { alignSelf: 'center' },
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  loading: { gap: STACK_GAP, paddingTop: SCREEN.paddingTop },
  rationale: { ...TYPE.body, marginBottom: 20 },
  add: { marginTop: 6 },
})
