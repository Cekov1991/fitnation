import { StyleSheet, Text, View } from 'react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

export interface Bar {
  name: string
  /** What stands across from the name. */
  value: string
  /** How much of the line is filled, 0 to 100. */
  percent: number
}

/** Numbers to compare: a name, its value, and a thin line that is as full as the number is big. */
export function Bars({ bars }: { bars: Bar[] }) {
  const { colors } = useTheme()
  return (
    <View style={styles.list}>
      {bars.map((bar) => (
        <View key={bar.name} accessible accessibilityLabel={`${bar.name}, ${bar.value}`} style={styles.bar}>
          <View style={styles.words}>
            <Text style={[styles.name, { color: colors.textPrimary }]}>{bar.name}</Text>
            <Text style={[styles.value, { color: bar.percent > 0 ? colors.textPrimary : colors.textMuted }]}>{bar.value}</Text>
          </View>
          <View style={[styles.line, { backgroundColor: colors.border }]}>
            <View style={[styles.full, { backgroundColor: colors.primary, width: `${Math.min(100, Math.max(0, bar.percent))}%` }]} />
          </View>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  list: { gap: 16 },
  bar: { gap: 7 },
  words: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  name: { ...TYPE.body, lineHeight: 21, flexShrink: 1 },
  value: { ...TYPE.name, fontWeight: '700', fontVariant: ['tabular-nums'] },
  line: { height: 4, borderRadius: 2, overflow: 'hidden' },
  full: { height: 4, borderRadius: 2 },
})
