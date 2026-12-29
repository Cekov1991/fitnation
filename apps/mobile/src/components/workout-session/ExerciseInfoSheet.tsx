import { ScrollView, StyleSheet } from 'react-native'
import { allowsWeightLogging, exerciseTargets } from '@fit-nation/shared'
import type { SessionExerciseDetail, WeightUnit } from '@fit-nation/shared'
import { SlideUpSheet } from '../ui/SlideUpSheet'
import { BestSetCard } from './BestSetCard'
import { TodayStory } from './TodayStory'

interface ExerciseInfoSheetProps {
  visible: boolean
  onClose: () => void
  detail: SessionExerciseDetail
  weightUnit: WeightUnit
}

/** The whole story behind the line over the sets (WhyLine): why today's target, last time's sets, the best set ever. */
export function ExerciseInfoSheet({ visible, onClose, detail, weightUnit }: ExerciseInfoSheetProps) {
  const { session_exercise: row, best_set: best } = detail
  const { sets, minReps, maxReps } = exerciseTargets(detail)
  const plan = [`${sets} sets`, `${minReps}–${maxReps} reps`, row.rest_seconds ? `rest ${row.rest_seconds}s` : null].filter(Boolean).join(' · ')

  return (
    <SlideUpSheet visible={visible} onClose={onClose} title={row.exercise?.name ?? 'Exercise'} titleSize="big" message={plan}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <TodayStory detail={detail} weightUnit={weightUnit} />
        {best && <BestSetCard best={best} weighted={allowsWeightLogging(row.exercise)} weightUnit={weightUnit} />}
      </ScrollView>
    </SlideUpSheet>
  )
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, marginTop: 16 },
  content: { gap: 24, paddingBottom: 8 },
})
