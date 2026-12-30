import { useMemo } from 'react'
import { useExercises } from '@fit-nation/shared'
import { usePickExercise } from '../../hooks/usePickExercise'
import { ExercisePage } from '../../components/exercises/ExercisePage'
import { Button } from '../../components/ui/Button'
import { PageFooter } from '../../components/ui/PageFooter'
import type { AppScreenProps } from '../../navigation/types'

export function ExerciseDetailScreen({ route, navigation }: AppScreenProps<'ExerciseDetail'>) {
  const { exerciseName, initialTab = 'performance', action } = route.params
  const { data: exercises = [] } = useExercises()
  const exercise = useMemo(
    () => exercises.find(e => e.name.toLowerCase() === exerciseName.toLowerCase()),
    [exercises, exerciseName]
  )

  const pickExercise = usePickExercise()
  const isSwapAction = action?.kind === 'swap-in-template' || action?.kind === 'swap-in-session'

  function handleAction() {
    if (!action || !exercise) return
    // This page and the list it was opened from.
    const pages = 2
    switch (action.kind) {
      case 'add-to-template':
        return pickExercise({ templateId: action.templateId }, exercise, pages)
      case 'swap-in-template':
        return pickExercise({ templateId: action.templateId, swaps: action.pivotId }, exercise, pages)
      case 'add-to-session':
        return pickExercise({ sessionId: action.sessionId }, exercise, pages)
      case 'swap-in-session':
        return pickExercise({ sessionId: action.sessionId, swaps: action.swapExerciseId }, exercise, pages)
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
              disabled={!exercise}
              onPress={handleAction}
            />
          </PageFooter>
        )
      }
    />
  )
}
