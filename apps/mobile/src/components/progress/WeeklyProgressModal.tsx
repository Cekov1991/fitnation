import { StyleSheet, Text, View } from 'react-native'
import { Check } from 'lucide-react-native'
import { useFitnessMetrics, useProfile, useWeightUnit, getWeeklyGoalMessage, formatVolume, formatVolumeFull, signPrefix } from '@fit-nation/shared'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Figure } from '../ui/Figure'
import { SectionHeader } from '../ui/SectionHeader'
import { Bars } from './Bars'
import { FigureRow, ProgressDetailModal } from './ProgressDetailModal'

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
// Height of the tallest bar in "Workouts per week". The count above a bar and the week label
// below it sit outside this, so a full bar never reaches the heading.
const WEEK_BAR_MAX_HEIGHT = 80

interface WeeklyProgressModalProps {
  visible: boolean
  onClose: () => void
}

function minutesToHours(minutes: number): string {
  const hours = minutes / 60
  return `${hours.toFixed(1)}h`
}

function formatIsoWeekLabel(week: string): string {
  const match = week.match(/W(\d+)/i)
  return match ? `W${match[1]}` : week
}

export function WeeklyProgressModal({ visible, onClose }: WeeklyProgressModalProps) {
  const { colors } = useTheme()
  const { data: metrics } = useFitnessMetrics()
  const { data: profileUser } = useProfile()
  const weightUnit = useWeightUnit()

  const weeklyProgress = metrics?.weekly_progress
  const percentage = weeklyProgress?.percentage ?? 0
  const trend = weeklyProgress?.trend ?? 'same'
  const currentWeekWorkouts = weeklyProgress?.current_week_workouts ?? 0
  const currentWeekVolume = weeklyProgress?.current_week_volume ?? 0
  const currentWeekTimeMinutes = weeklyProgress?.current_week_time_minutes ?? 0
  const previousWeekVolume = weeklyProgress?.previous_week_volume ?? 0
  const volumeDifference = weeklyProgress?.volume_difference ?? 0
  const volumeDifferencePercent = weeklyProgress?.volume_difference_percent ?? 0
  const dailyBreakdown = weeklyProgress?.daily_breakdown ?? []
  const historicalWeeks = weeklyProgress?.historical_weeks ?? []
  const trainingDaysGoal = profileUser?.profile?.training_days_per_week ?? null
  const weeklyGoalMessage = getWeeklyGoalMessage(currentWeekWorkouts, trainingDaysGoal)

  const isPositive = trend === 'up'
  const isNeutral = trend === 'same'

  const trendColor = trend === 'down' ? colors.error : colors.primary
  const trendLabel = trend === 'up' ? 'IMPROVING' : trend === 'same' ? 'STEADY' : 'DECLINING'
  const goalReached = trainingDaysGoal != null && currentWeekWorkouts >= trainingDaysGoal

  const mostInADay = Math.max(1, ...dailyBreakdown.map((day) => day.volume))
  const mostInAWeek = Math.max(1, ...historicalWeeks.map((week) => week.workouts))
  const mostOfTwo = Math.max(1, currentWeekVolume, previousWeekVolume)
  const volume = (value: number) => `${formatVolumeFull(value)} ${weightUnit}`

  return (
    <ProgressDetailModal
      visible={visible}
      onClose={onClose}
      title="Weekly Progress"
      value={`${signPrefix(percentage)}${Math.round(percentage)}%`}
      state={{ label: `${trendLabel} · vs Last Week`, color: trendColor }}
    >
      <FigureRow>
        <Figure size="small" value={String(currentWeekWorkouts)} label="Workouts" />
        <Figure size="small" value={formatVolume(currentWeekVolume)} label={`Volume (${weightUnit})`} />
        <Figure size="small" value={minutesToHours(currentWeekTimeMinutes)} label="Total Time" />
      </FigureRow>

      {weeklyGoalMessage && (
        <View style={styles.goal}>
          {goalReached && <Check size={18} color={colors.done} />}
          <Text style={[styles.goalText, { color: colors.textPrimary }]}>{weeklyGoalMessage}</Text>
        </View>
      )}

      {dailyBreakdown.length > 0 && (
        <>
          <SectionHeader title="Daily Breakdown" subtitle="Training Volume" />
          <Bars
            bars={dailyBreakdown.map((day) => ({
              name: DAY_NAMES[day.day_of_week] ?? '',
              value: day.workouts > 0 ? volume(day.volume) : 'Rest',
              percent: (day.volume / mostInADay) * 100,
            }))}
          />
        </>
      )}

      {historicalWeeks.length > 0 && (
        <>
          <SectionHeader title={`Workouts per week (last ${historicalWeeks.length})`} />
          <View style={styles.weeks}>
            {historicalWeeks.map((week) => (
              <View key={week.week} style={styles.week}>
                <Text style={[styles.count, { color: colors.textPrimary }]}>{week.workouts > 0 ? week.workouts : ''}</Text>
                <View
                  style={[
                    styles.column,
                    {
                      height: Math.max((week.workouts / mostInAWeek) * WEEK_BAR_MAX_HEIGHT, 4),
                      backgroundColor: week.workouts > 0 ? colors.primary : colors.border,
                    },
                  ]}
                />
                <Text style={[styles.weekLabel, { color: colors.textSecondary }]}>{formatIsoWeekLabel(week.week)}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      <SectionHeader title="Comparison" />
      <Bars
        bars={[
          { name: 'Last Week', value: volume(currentWeekVolume), percent: (currentWeekVolume / mostOfTwo) * 100 },
          { name: 'The Week Before', value: volume(previousWeekVolume), percent: (previousWeekVolume / mostOfTwo) * 100 },
        ]}
      />
      <View style={styles.difference}>
        <Text style={[styles.differenceName, { color: colors.textPrimary }]}>Difference</Text>
        <Text style={[styles.differenceValue, { color: volumeDifference < 0 ? colors.error : colors.textPrimary }]}>
          {`${signPrefix(volumeDifference)}${volume(volumeDifference)} (${signPrefix(volumeDifferencePercent)}${Math.round(volumeDifferencePercent)}%)`}
        </Text>
      </View>
    </ProgressDetailModal>
  )
}

const styles = StyleSheet.create({
  goal: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18 },
  goalText: { ...TYPE.name, flexShrink: 1 },
  weeks: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  week: { flex: 1, alignItems: 'center', gap: 8 },
  count: { ...TYPE.second, fontWeight: '700' },
  column: { width: '60%', maxWidth: 22, borderRadius: 4 },
  weekLabel: { fontSize: 12, lineHeight: 16 },
  difference: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 18 },
  differenceName: TYPE.body,
  differenceValue: { ...TYPE.name, fontWeight: '700', textAlign: 'right', flexShrink: 1, fontVariant: ['tabular-nums'] },
})
