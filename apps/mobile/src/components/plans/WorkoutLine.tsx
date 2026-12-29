import type { ReactNode } from 'react'
import { estimateWorkoutDuration } from '@fit-nation/shared'
import type { WorkoutTemplateResource } from '@fit-nation/shared'
import { workoutMetaLine } from '../../lib/programOverview'
import { ExerciseRow } from '../exercises/ExerciseRow'

interface WorkoutLineProps {
  workout: WorkoutTemplateResource
  onPress: () => void
  right?: ReactNode
}

/** A workout in a list, with the photo of its first exercise. */
export function WorkoutLine({ workout, onPress, right }: WorkoutLineProps) {
  const exercises = workout.exercises ?? []
  return (
    <ExerciseRow
      name={workout.name}
      image={exercises[0]?.image}
      meta={workoutMetaLine(exercises.length, estimateWorkoutDuration(exercises))}
      onPress={onPress}
      right={right}
    />
  )
}
