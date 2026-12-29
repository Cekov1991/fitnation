import { StyleSheet, View } from 'react-native'
import { allowsWeightLogging, exerciseTargets } from '@fit-nation/shared'
import type { SessionExerciseDetail, WeightUnit } from '@fit-nation/shared'
import { LastSessionCard } from './LastSessionCard'
import { ProgressionBanner } from './ProgressionBanner'
import { progressionOf } from './progressionCopy'

/** Why today's target is what it is, and the sets it came from: behind the line over the sets, and first in the exercise's history. */
export function TodayStory({ detail, weightUnit }: { detail: SessionExerciseDetail; weightUnit: WeightUnit }) {
  const { session_exercise: row, previous_sets } = detail
  const { minReps, maxReps } = exerciseTargets(detail)
  return (
    <View style={styles.story}>
      <ProgressionBanner copy={progressionOf(detail, weightUnit)} />
      {previous_sets.length > 0 && (
        <LastSessionCard
          sets={previous_sets}
          weighted={allowsWeightLogging(row.exercise)}
          weightUnit={weightUnit}
          minReps={minReps}
          maxReps={maxReps}
          progressionMode={row.progression_mode}
          totalRepsTarget={row.total_reps_target}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({ story: { gap: 24 } })
