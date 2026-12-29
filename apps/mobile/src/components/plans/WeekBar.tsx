import { StyleSheet, View } from 'react-native'
import { useTheme } from '../../context/ThemeContext'
import type { ProgramWeek } from '../../lib/programOverview'

/** Past this many weeks the pieces would be slivers: then it is one line. */
const MOST_PIECES = 12

/** How far someone is in a program: a piece for every week, as full as its workouts are done. */
export function WeekBar({ weeks }: { weeks: ReadonlyArray<Pick<ProgramWeek, 'weekNumber' | 'workouts' | 'completedCount'>> }) {
  const { colors } = useTheme()
  const share = (done: number, all: number) => (all > 0 ? Math.min(1, done / all) : 0)
  const pieces =
    weeks.length > MOST_PIECES
      ? [
          share(
            weeks.reduce((sum, week) => sum + week.completedCount, 0),
            weeks.reduce((sum, week) => sum + week.workouts.length, 0),
          ),
        ]
      : weeks.map((week) => share(week.completedCount, week.workouts.length))
  return (
    <View style={styles.bar}>
      {pieces.map((full, index) => (
        <View key={index} style={[styles.piece, { backgroundColor: colors.border }]}>
          <View style={[styles.full, { backgroundColor: colors.done, width: `${full * 100}%` }]} />
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: 5 },
  piece: { flex: 1, height: 5, borderRadius: 3, overflow: 'hidden' },
  full: { height: 5, borderRadius: 3 },
})
