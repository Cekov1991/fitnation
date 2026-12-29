import { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { formatRepRange, planRowWeight, useWeightUnit } from '@fit-nation/shared'
import type { PlanResource, WorkoutTemplateResource } from '@fit-nation/shared'
import { EmptyState } from '../ui/EmptyState'
import { ExerciseRow, EXERCISE_ROW } from '../exercises/ExerciseRow'

interface WorkoutExercisesProps {
  template: WorkoutTemplateResource
  /** The plan it belongs to: a plan the app made shows no weights (planRowWeight). */
  plan: Pick<PlanResource, 'is_auto_generated'> | null
  onPressExercise: (name: string) => void
}

/** What a workout has in it, in order, with what to do of each. */
export function WorkoutExercises({ template, plan, onPressExercise }: WorkoutExercisesProps) {
  const weightUnit = useWeightUnit()
  const exercises = useMemo(
    () => [...(template.exercises ?? [])].sort((a, b) => (a.pivot?.order ?? 0) - (b.pivot?.order ?? 0)),
    [template],
  )

  if (exercises.length === 0) return <EmptyState variant="inline" title="No exercises in this workout" />
  return (
    <View style={styles.list}>
      {exercises.map((exercise) => {
        const sets = exercise.pivot?.target_sets ?? 0
        const reps = formatRepRange(exercise.pivot?.min_target_reps ?? 0, exercise.pivot?.max_target_reps ?? 0)
        const weight = planRowWeight(exercise.pivot, plan)
        return (
          <ExerciseRow
            key={exercise.pivot?.id ?? exercise.id}
            name={exercise.name}
            image={exercise.image}
            meta={`${sets} sets × ${reps} reps${weight ? ` × ${weight} ${weightUnit}` : ''}`}
            onPress={() => onPressExercise(exercise.name)}
          />
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({ list: { gap: EXERCISE_ROW.rowGap } })
