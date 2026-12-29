import { useMemo } from 'react'
import {
  useAddSessionExercise,
  useAddTemplateExercise,
  useExercises,
  useSwapSessionExercise,
  useSwapTemplateExercise,
} from '@fit-nation/shared'
import { ExercisePage } from '../../components/exercises/ExercisePage'
import { Button } from '../../components/ui/Button'
import { PageFooter } from '../../components/ui/PageFooter'
import { showToast } from '../../lib/toast'
import type { AppScreenProps } from '../../navigation/types'

export function ExerciseDetailScreen({ route, navigation }: AppScreenProps<'ExerciseDetail'>) {
  const { exerciseName, initialTab = 'performance', action } = route.params
  const { data: exercises = [] } = useExercises()
  const exercise = useMemo(
    () => exercises.find(e => e.name.toLowerCase() === exerciseName.toLowerCase()),
    [exercises, exerciseName]
  )

  const addTemplateExercise = useAddTemplateExercise()
  const swapTemplateExercise = useSwapTemplateExercise()
  const addSessionExercise = useAddSessionExercise()
  const swapSessionExercise = useSwapSessionExercise()

  const isSwapAction = action?.kind === 'swap-in-template' || action?.kind === 'swap-in-session'
  const actionPending =
    addTemplateExercise.isPending ||
    swapTemplateExercise.isPending ||
    addSessionExercise.isPending ||
    swapSessionExercise.isPending

  async function handleAction() {
    if (!action || !exercise || actionPending) return
    try {
      switch (action.kind) {
        case 'add-to-template':
          await addTemplateExercise.mutateAsync({
            templateId: action.templateId,
            data: {
              exercise_id: exercise.id,
              target_sets: 3,
              min_target_reps: 8,
              max_target_reps: 12,
            },
          })
          break
        case 'swap-in-template':
          await swapTemplateExercise.mutateAsync({
            templateId: action.templateId,
            pivotId: action.pivotId,
            data: { exercise_id: exercise.id },
          })
          break
        case 'add-to-session':
          await addSessionExercise.mutateAsync({
            sessionId: action.sessionId,
            data: { exercise_id: exercise.id },
          })
          break
        case 'swap-in-session':
          await swapSessionExercise.mutateAsync({
            sessionId: action.sessionId,
            exerciseId: action.swapExerciseId,
            data: { exercise_id: exercise.id },
          })
          break
      }
      navigation.pop(2)
    } catch (e: any) {
      showToast(e?.message || (isSwapAction ? 'Failed to swap exercise' : 'Failed to add exercise'), 'error')
    }
  }

  return (
    <ExercisePage
      exercise={exercise}
      name={exerciseName}
      initialTab={initialTab}
      onBack={() => navigation.goBack()}
      footer={
        // Opened from a picker: what this visit is for, in words
        action && (
          <PageFooter>
            <Button
              label={isSwapAction ? 'Swap to This Exercise' : 'Add This Exercise'}
              loading={actionPending}
              disabled={!exercise}
              onPress={handleAction}
            />
          </PageFooter>
        )
      }
    />
  )
}
