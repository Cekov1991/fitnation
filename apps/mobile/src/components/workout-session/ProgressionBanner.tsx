import { StyleSheet, Text, View } from 'react-native'
import { Sparkles, Target, TrendingDown, TrendingUp } from 'lucide-react-native'
import type { LucideIcon } from 'lucide-react-native'
import { formatWeight } from '@fit-nation/shared'
import type { WeightUnit } from '@fit-nation/shared'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Button } from '../ui/Button'
import type { ProgressionCopy, ProgressionKind } from './progressionCopy'

/**
 * Above the first set: where today's targets came from — a new exercise, a
 * tough last session, a session that earned more weight — and, after a tough
 * one, the choice between one step down and the current weight. The words are
 * progressionCopy(); this only draws them.
 */
const ICONS: Record<ProgressionKind, LucideIcon> = {
  new: Sparkles,
  tough: TrendingDown,
  heavier: TrendingUp,
  total: Target,
}

interface ProgressionBannerProps {
  copy: ProgressionCopy
  weightUnit: WeightUnit
  /** "Use 60 kg": put the lighter weight into the Weight field. */
  onUseWeight?: (weight: number) => void
  /** "Keep 62.5": stay with today's suggestion and dismiss the banner. */
  onKeep?: () => void
}

export function ProgressionBanner({ copy, weightUnit, onUseWeight, onKeep }: ProgressionBannerProps) {
  const { colors } = useTheme()
  const tone = { info: colors.primary, warning: colors.warning, success: colors.success }[copy.tone]
  const Icon = ICONS[copy.kind]

  return (
    <View>
      <View style={styles.row}>
        <Icon size={22} color={tone} />
        <View style={styles.text}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{copy.title}</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>{copy.body}</Text>
        </View>
      </View>

      {copy.offer && onUseWeight && onKeep && (
        <View style={styles.actions}>
          <Button
            size="sm"
            label={`Use ${formatWeight(copy.offer.use)} ${weightUnit}`}
            onPress={() => onUseWeight(copy.offer!.use)}
            style={styles.action}
          />
          <Button
            size="sm"
            variant="secondary"
            label={`Keep ${formatWeight(copy.offer.keep)}`}
            onPress={onKeep}
            style={styles.action}
          />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  text: { flex: 1, minWidth: 0 },
  title: TYPE.name,
  body: { ...TYPE.second, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  action: { flex: 1 },
})
