import { useExercises, useSession, useWeightUnit } from '@fit-nation/shared'
import { ExercisePage } from '../../components/exercises/ExercisePage'
import { TodayStory } from '../../components/workout-session/TodayStory'
import type { AppScreenProps } from '../../navigation/types'

/** The exercise's page from a workout under way: its history starts with today. */
export function WorkoutSessionExerciseDetailScreen({ route, navigation }: AppScreenProps<'WorkoutSessionExerciseDetail'>) {
  const { sessionId, exerciseId, tab } = route.params
  const { data: exercises = [] } = useExercises()
  const { data: session } = useSession(Number(sessionId))
  const weightUnit = useWeightUnit()
  const detail = session?.exercises?.find((e) => e.session_exercise.exercise_id === exerciseId)
  const exercise = exercises.find((e) => e.id === exerciseId) ?? detail?.session_exercise.exercise ?? undefined

  return (
    <ExercisePage
      exercise={exercise}
      name={exercise?.name ?? ''}
      initialTab={tab}
      today={detail && <TodayStory detail={detail} weightUnit={weightUnit} />}
      onBack={() => navigation.goBack()}
    />
  )
}
