import { StyleSheet, Text, View } from 'react-native'
import { Equal, Sparkles, Target, TrendingDown, TrendingUp } from 'lucide-react-native'
import type { LucideIcon } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import type { ProgressionCopy, ProgressionKind } from './progressionCopy'

const ICONS: Record<ProgressionKind, LucideIcon> = {
  new: Sparkles,
  tough: TrendingDown,
  heavier: TrendingUp,
  total: Target,
  same: Equal,
}

/** The icon and its colour, the same on the line over the sets and in the story behind it. */
export function useProgressionIcon({ kind, tone }: ProgressionCopy) {
  const { colors } = useTheme()
  return {
    Icon: ICONS[kind],
    tint: { info: colors.primary, warning: colors.warning, success: colors.success, quiet: colors.textSecondary }[tone],
  }
}

/** Where today's target came from, and what makes it go up. The words are progressionCopy(); this only draws them. */
export function ProgressionBanner({ copy }: { copy: ProgressionCopy }) {
  const { colors } = useTheme()
  const { Icon, tint } = useProgressionIcon(copy)
  return (
    <View style={styles.row}>
      <Icon size={22} color={tint} />
      <View style={styles.text}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{copy.title}</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>{copy.body}</Text>
        {copy.next && <Text style={[styles.body, styles.next, { color: colors.textSecondary }]}>{copy.next}</Text>}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  text: { flex: 1, minWidth: 0 },
  title: TYPE.name,
  body: { ...TYPE.body, marginTop: 4 },
  next: { marginTop: 10 },
})
