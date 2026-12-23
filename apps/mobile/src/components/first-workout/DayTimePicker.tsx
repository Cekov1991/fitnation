import { StyleSheet, View } from 'react-native'
import { dayOptions, hourLabel, hourOptions } from '../../lib/firstWorkout'
import { Chip, FieldLabel, fieldStyles } from '../profile/fields'

/** Chips per row: names need width ("Tomorrow"), hours do not. */
export const DAY_TIME_PICKER = { firstDays: 3, hoursPerRow: 5 } as const

interface DayTimePickerProps {
  /** Decides which days and hours are still open; pass a fresh one as time goes by. */
  now: Date
  /** Days from today. */
  dayOffset: number
  /** Null until an hour is picked. */
  hour: number | null
  onChangeDay: (dayOffset: number) => void
  onChangeHour: (hour: number) => void
}

/** A day in the coming week and a whole hour on it, as two groups of single-choice chips. */
export function DayTimePicker({ now, dayOffset, hour, onChangeDay, onChangeHour }: DayTimePickerProps) {
  const days = dayOptions(now)
  const dayRows = [days.slice(0, DAY_TIME_PICKER.firstDays), days.slice(DAY_TIME_PICKER.firstDays)]
  const hours = hourOptions(now, dayOffset)
  const hourRows = Array.from({ length: Math.ceil(hours.length / DAY_TIME_PICKER.hoursPerRow) }, (_, i) =>
    hours.slice(i * DAY_TIME_PICKER.hoursPerRow, (i + 1) * DAY_TIME_PICKER.hoursPerRow),
  )

  return (
    <View>
      <FieldLabel style={styles.label}>Day</FieldLabel>
      <View style={styles.rows} accessibilityRole="radiogroup">
        {dayRows.map((row, i) => (
          <View key={i} style={fieldStyles.chipRow}>
            {row.map((day) => (
              <Chip key={day.offset} label={day.label} selected={day.offset === dayOffset} onPress={() => onChangeDay(day.offset)} size="sm" />
            ))}
          </View>
        ))}
      </View>

      <FieldLabel style={[styles.label, styles.secondLabel]}>Time</FieldLabel>
      <View style={styles.rows} accessibilityRole="radiogroup">
        {hourRows.map((row, i) => (
          <View key={i} style={fieldStyles.chipRow}>
            {row.map((value) => (
              <Chip key={value} label={hourLabel(value)} selected={value === hour} onPress={() => onChangeHour(value)} size="sm" />
            ))}
            {/* A short last row keeps the chips above it in their columns. */}
            {Array.from({ length: DAY_TIME_PICKER.hoursPerRow - row.length }, (_, gap) => (
              <View key={`gap-${gap}`} style={styles.gap} />
            ))}
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  label: { marginBottom: 8 },
  secondLabel: { marginTop: 20 },
  rows: { gap: 10 },
  gap: { flex: 1 },
})
