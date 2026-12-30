import { useMemo } from 'react'
import {
  useExercises,
  useSwapSessionExercise,
  useSwapTemplateExercise,
} from '@fit-nation/shared'
import { useAddExercise } from '../../hooks/useAddExercise'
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

  const addExercise = useAddExercise()
  const swapTemplateExercise = useSwapTemplateExercise()
  const swapSessionExercise = useSwapSessionExercise()

  const isSwapAction = action?.kind === 'swap-in-template' || action?.kind === 'swap-in-session'
  const actionPending = swapTemplateExercise.isPending || swapSessionExercise.isPending

  async function handleAction() {
    if (!action || !exercise || actionPending) return
    // This page and the list it was opened from.
    if (action.kind === 'add-to-template') return addExercise({ kind: 'template', templateId: action.templateId }, exercise, 2)
    if (action.kind === 'add-to-session') return addExercise({ kind: 'session', sessionId: action.sessionId }, exercise, 2)
    try {
      switch (action.kind) {
        case 'swap-in-template':
          await swapTemplateExercise.mutateAsync({
            templateId: action.templateId,
            pivotId: action.pivotId,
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
      showToast(e?.message || 'Failed to swap exercise', 'error')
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
