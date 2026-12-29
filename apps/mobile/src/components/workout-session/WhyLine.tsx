import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { ChevronRight } from 'lucide-react-native'
import { formatWeight } from '@fit-nation/shared'
import type { WeightUnit } from '@fit-nation/shared'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Button } from '../ui/Button'
import { useProgressionIcon } from './ProgressionBanner'
import type { ProgressionCopy } from './progressionCopy'

interface WhyLineProps {
  copy: ProgressionCopy
  /** copy.line, or what became of it once the choice was made. */
  line: string
  onOpen: () => void
  /** Only while the choice is open: the lighter weight to use, or today's to keep. */
  choice?: { onUse: (weight: number) => void; onKeep: () => void }
  weightUnit: WeightUnit
}

/**
 * Why the weight is what it is today, over the sets and there for as long as
 * the exercise is: nobody has to catch it at the right moment. A tap tells the
 * whole story (ExerciseInfoSheet).
 */
export function WhyLine({ copy, line, onOpen, choice, weightUnit }: WhyLineProps) {
  const { colors } = useTheme()
  const { Icon, tint } = useProgressionIcon(copy)
  return (
    <View>
      <TouchableOpacity onPress={onOpen} activeOpacity={0.7} accessibilityRole="button" accessibilityHint="Tells you why" style={styles.line}>
        <Icon size={20} color={tint} />
        <Text style={[styles.words, { color: colors.textPrimary }]}>{line}</Text>
        <ChevronRight size={18} color={colors.textSecondary} />
      </TouchableOpacity>
      {copy.offer && choice && (
        // Both quiet: Log Set stays the one solid button.
        <View style={styles.choice}>
          <Button
            size="sm"
            variant="secondary"
            label={`Use ${formatWeight(copy.offer.use)} ${weightUnit}`}
            onPress={() => choice.onUse(copy.offer!.use)}
            style={styles.fill}
          />
          <Button size="sm" variant="secondary" label={`Keep ${formatWeight(copy.offer.keep)}`} onPress={choice.onKeep} style={styles.fill} />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 6 },
  words: { ...TYPE.second, fontWeight: '600', flexShrink: 1 },
  choice: { flexDirection: 'row', gap: 10, paddingTop: 2, paddingBottom: 6 },
  fill: { flex: 1 },
})
