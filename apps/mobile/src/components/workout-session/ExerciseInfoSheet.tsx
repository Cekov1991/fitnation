import { ScrollView, StyleSheet, Text } from 'react-native'
import type { BestSetResource, SetLogResource, WeightUnit } from '@fit-nation/shared'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { SlideUpSheet } from '../ui/SlideUpSheet'
import { ProgressionBanner } from './ProgressionBanner'
import { BestSetCard } from './BestSetCard'
import { LastSessionCard } from './LastSessionCard'
import type { ProgressionCopy } from './progressionCopy'
import type { LastSessionTargets } from './lastSession'

/**
 * PROTOTYPE (variant D of the logging-screen prototype): every reference block
 * that used to sit in the exercise scroll — the progression story (with its
 * Use/Keep choice), the all-time best and the last-session table — behind the
 * ⓘ button on the set-log card, so the scroll holds only the sets.
 */
interface ExerciseInfoSheetProps {
  visible: boolean
  onClose: () => void
  exerciseName: string
  /** "3 sets · 8–12 reps · rest 90s" */
  metaLine: string
  banner: ProgressionCopy | null
  weightUnit: WeightUnit
  /** Present only while the banner's choice is still open. */
  onUseWeight?: (weight: number) => void
  onKeep?: () => void
  best: BestSetResource | null | undefined
  weighted: boolean
  previousSets: SetLogResource[]
  minReps: number
  maxReps: number
  progressionMode: LastSessionTargets['progressionMode']
  totalRepsTarget: number | null | undefined
}

export function ExerciseInfoSheet({
  visible,
  onClose,
  exerciseName,
  metaLine,
  banner,
  weightUnit,
  onUseWeight,
  onKeep,
  best,
  weighted,
  previousSets,
  minReps,
  maxReps,
  progressionMode,
  totalRepsTarget,
}: ExerciseInfoSheetProps) {
  const { colors } = useTheme()

  return (
    <SlideUpSheet visible={visible} onClose={onClose} title={exerciseName} titleSize="big" message={metaLine}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {banner && (
          <ProgressionBanner
            copy={banner}
            weightUnit={weightUnit}
            onUseWeight={onUseWeight}
            onKeep={onKeep}
          />
        )}
        {best && <BestSetCard best={best} weighted={weighted} weightUnit={weightUnit} />}
        {previousSets.length > 0 && (
          <LastSessionCard
            sets={previousSets}
            weighted={weighted}
            weightUnit={weightUnit}
            minReps={minReps}
            maxReps={maxReps}
            progressionMode={progressionMode}
            totalRepsTarget={totalRepsTarget}
          />
        )}
        {!banner && !best && previousSets.length === 0 && (
          <Text style={[styles.nothing, { color: colors.textSecondary }]}>
            History will show up here after the first session with this exercise.
          </Text>
        )}
      </ScrollView>
    </SlideUpSheet>
  )
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, marginTop: 16 },
  content: { gap: 10, paddingBottom: 8 },
  nothing: TYPE.body,
})
