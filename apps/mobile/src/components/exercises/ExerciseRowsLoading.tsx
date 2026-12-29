import { StyleSheet, View } from 'react-native'
import { withAlpha } from '@fit-nation/shared'
import { SCREEN } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'
import { EXERCISE_ROW } from './ExerciseRow'

const ROWS = Array.from({ length: 9 }, (_, index) => index)

/** The rows of a list of exercises before they are there: a photo and two lines each. It stands still, so it costs nothing while the page comes in. */
export function ExerciseRowsLoading() {
  const { colors } = useTheme()
  const shade = { backgroundColor: withAlpha(colors.textPrimary, 0.07) }
  return (
    <View style={styles.list} accessibilityLabel="Loading exercises">
      {ROWS.map((row) => (
        <View key={row} style={styles.row}>
          <View style={[styles.thumb, shade]} />
          <View style={styles.lines}>
            <View style={[styles.line, shade, { width: row % 3 === 0 ? '62%' : row % 3 === 1 ? '48%' : '55%' }]} />
            <View style={[styles.line, styles.second, shade]} />
          </View>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  list: { flex: 1, overflow: 'hidden', paddingHorizontal: SCREEN.paddingX, gap: EXERCISE_ROW.rowGap },
  row: { flexDirection: 'row', alignItems: 'center', gap: EXERCISE_ROW.gap },
  thumb: { width: EXERCISE_ROW.thumb, height: EXERCISE_ROW.thumb, borderRadius: EXERCISE_ROW.thumbRadius },
  lines: { flex: 1, gap: 9 },
  line: { height: 13, borderRadius: 6 },
  second: { width: '34%', height: 10 },
})
