import { StyleSheet, Text, View } from 'react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

interface WeekDotsProps {
  done: number
  /** Workouts someone wants to do in a week; without it there are only words. */
  goal: number | null | undefined
  words: string
}

/** The week as dots, filled for every workout done, and what they say. */
export function WeekDots({ done, goal, words }: WeekDotsProps) {
  const { colors } = useTheme()
  return (
    <View accessible accessibilityLabel={words} style={styles.row}>
      {!!goal && (
        <View style={styles.dots}>
          {Array.from({ length: goal }, (_, i) => (
            <View
              key={i}
              style={[styles.dot, i < done ? { backgroundColor: colors.done, borderColor: colors.done } : { borderColor: colors.textMuted }]}
            />
          ))}
        </View>
      )}
      <Text style={[styles.words, { color: colors.textPrimary }]}>{words}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  words: TYPE.name,
})
