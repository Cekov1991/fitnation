import { useExercises } from '@fit-nation/shared'
import { ExercisePage } from '../../components/exercises/ExercisePage'
import type { AppScreenProps } from '../../navigation/types'

/** The exercise's page from a workout under way: how it went last time comes first. */
export function WorkoutSessionExerciseDetailScreen({ route, navigation }: AppScreenProps<'WorkoutSessionExerciseDetail'>) {
  const { exerciseId } = route.params
  const { data: exercises = [] } = useExercises()
  const exercise = exercises.find((e) => e.id === exerciseId)

  return <ExercisePage exercise={exercise} name={exercise?.name ?? ''} initialTab="performance" onBack={() => navigation.goBack()} />
}
