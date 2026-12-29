import { useState, useMemo, useCallback } from 'react'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { Check, ChevronLeft, ChevronRight, Clock } from 'lucide-react-native'
import {
  useFitnessMetrics,
  useProfile,
  useCalendar,
  formatCalendarDateKey,
  getWeekStartMonday,
  formatWeekRangeLabel,
  addDaysToCalendarDateKey,
  formatDate,
  formatDuration,
  signPrefix,
} from '@fit-nation/shared'
import type { WorkoutSessionCalendarResource } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { SCREEN } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { Figure } from '../../components/ui/Figure'
import { LineRow } from '../../components/ui/LineRow'
import { Page } from '../../components/ui/Page'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { ErrorState } from '../../components/ui/ErrorState'
import { PageTitle } from '../../components/ui/ScreenHeader'
import { SectionHeader } from '../../components/ui/SectionHeader'
import { WordTabs } from '../../components/ui/WordTabs'
import { StrengthScoreModal, needsBodyWeight } from '../../components/progress/StrengthScoreModal'
import { BalanceModal } from '../../components/progress/BalanceModal'
import { WeeklyProgressModal } from '../../components/progress/WeeklyProgressModal'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { AppStackParamList } from '../../navigation/types'

type Nav = NativeStackNavigationProp<AppStackParamList>

const PROGRESS_TABS = [
  { id: 'calendar', label: 'Calendar' },
  { id: 'metrics', label: 'Metrics' },
] as const

type ProgressTab = (typeof PROGRESS_TABS)[number]['id']

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

interface MetricRowProps {
  title: string
  value: string
  subtitle?: string
  onPress: () => void
}

/** One of the three numbers, the way to the page behind it. */
function MetricRow({ title, value, subtitle, onPress }: MetricRowProps) {
  const { colors } = useTheme()
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      style={[styles.metric, { borderBottomColor: colors.borderSubtle }]}
    >
      <Figure size="huge" value={value} label={title} style={styles.fill}>
        {!!subtitle && <Text style={[styles.metricSub, { color: colors.textSecondary }]}>{subtitle}</Text>}
      </Figure>
      <ChevronRight size={20} color={colors.textMuted} />
    </TouchableOpacity>
  )
}

export function ProgressScreen() {
  const { colors } = useTheme()
  const navigation = useNavigation<Nav>()
  const [progressTab, setProgressTab] = useState<ProgressTab>('calendar')
  const [isStrengthModalOpen, setStrengthModalOpen] = useState(false)
  const [isBalanceModalOpen, setBalanceModalOpen] = useState(false)
  const [isWeeklyModalOpen, setWeeklyModalOpen] = useState(false)

  // Calendar state
  const todayAnchor = useMemo(() => new Date(), [])
  const [weekStartMonday, setWeekStartMonday] = useState<Date>(() => getWeekStartMonday(todayAnchor))
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() =>
    formatCalendarDateKey(todayAnchor)
  )
  const todayKey = useMemo(() => formatCalendarDateKey(todayAnchor), [todayAnchor])

  const weekEnd = useMemo(() => {
    const end = new Date(weekStartMonday)
    end.setDate(weekStartMonday.getDate() + 6)
    end.setHours(23, 59, 59, 999)
    return end
  }, [weekStartMonday])

  const isCurrentWeek = useMemo(
    () =>
      formatCalendarDateKey(getWeekStartMonday(todayAnchor)) ===
      formatCalendarDateKey(weekStartMonday),
    [todayAnchor, weekStartMonday]
  )

  const { data: calendar, isLoading: isCalendarLoading } = useCalendar(
    formatCalendarDateKey(weekStartMonday),
    formatCalendarDateKey(weekEnd)
  )

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, WorkoutSessionCalendarResource[]>()
    if (calendar?.sessions) {
      calendar.sessions.forEach((session: WorkoutSessionCalendarResource) => {
        const list = map.get(session.date) ?? []
        list.push(session)
        map.set(session.date, list)
      })
      map.forEach((list) => list.sort((a, b) => b.id - a.id))
    }
    return map
  }, [calendar])

  const weekData = useMemo(() => {
    return Array.from({ length: 7 }).map((_, index) => {
      const date = new Date(weekStartMonday)
      date.setDate(weekStartMonday.getDate() + index)
      const dateKey = formatCalendarDateKey(date)
      const sessions = sessionsByDate.get(dateKey) ?? []
      const allCompleted = sessions.length > 0 && sessions.every((s) => s.completed)
      const progress =
        sessions.length > 0
          ? sessions.reduce((acc, s) => acc + (s.completed ? 100 : 50), 0) / sessions.length
          : 0
      return {
        day: WEEKDAY_LABELS[index],
        date: date.getDate(),
        dateKey,
        sessions,
        progress,
        isToday: dateKey === todayKey,
        isCompleted: allCompleted,
      }
    })
  }, [weekStartMonday, sessionsByDate, todayKey])

  const selectedSessions = sessionsByDate.get(selectedDateKey) ?? []

  const handleWeekShift = useCallback(
    (direction: 'prev' | 'next') => {
      const delta = direction === 'prev' ? -7 : 7
      const monday = new Date(weekStartMonday)
      monday.setDate(monday.getDate() + delta)
      setWeekStartMonday(monday)
      setSelectedDateKey(addDaysToCalendarDateKey(selectedDateKey, delta))
    },
    [weekStartMonday, selectedDateKey]
  )

  // Metrics
  const { data: metrics, isLoading: isMetricsLoading, isError: isMetricsError, refetch: refetchMetrics } = useFitnessMetrics()

  const { data: profile } = useProfile()
  const lacksWeight = needsBodyWeight(profile)
  const strengthScoreValue = metrics?.strength_score && !lacksWeight
    ? `${metrics.strength_score.current}`
    : '--'
  const strengthScoreSubtitle = lacksWeight
    ? 'Needs your body weight'
    : metrics?.strength_score
    ? `${metrics.strength_score.level} • +${metrics.strength_score.recent_gain}`
    : undefined

  const balanceValue = metrics?.strength_balance
    ? `${metrics.strength_balance.percentage}%`
    : '--'
  const balanceSubtitle = metrics?.strength_balance
    ? (() => {
        const groups = metrics.strength_balance.muscle_groups ?? {}
        const activeCount = Object.values(groups).filter((v) => (v as number) > 0).length
        const change = metrics.strength_balance.recent_change
        const sign = signPrefix(change)
        return `${metrics.strength_balance.level} • ${sign}${change}% • ${activeCount} active`
      })()
    : undefined

  const weeklyValue = metrics?.weekly_progress
    ? (() => {
        const sign = signPrefix(metrics.weekly_progress.percentage)
        return `${sign}${metrics.weekly_progress.percentage}%`
      })()
    : '--'
  const weeklySubtitle = metrics?.weekly_progress
    ? `${metrics.weekly_progress.current_week_workouts} workouts`
    : undefined

  if (isMetricsError) {
    return (
      <Page inTabs>
        <ErrorState message="Failed to load progress data" onRetry={refetchMetrics} />
      </Page>
    )
  }

  return (
    <Page inTabs>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageTitle title="Progress" subtitle="Track your fitness journey" />

        <WordTabs tabs={PROGRESS_TABS} active={progressTab} onChange={setProgressTab} style={styles.tabs} />

        {progressTab === 'calendar' && (
          <>
            <View style={styles.weekPicker}>
              <TouchableOpacity
                onPress={() => handleWeekShift('prev')}
                accessibilityRole="button"
                accessibilityLabel="Week before"
                style={styles.arrow}
              >
                <ChevronLeft size={22} color={colors.textPrimary} />
              </TouchableOpacity>
              <Text style={[styles.weekLabel, { color: colors.textPrimary }]}>
                {isCurrentWeek ? 'This week' : formatWeekRangeLabel(weekStartMonday)}
              </Text>
              <TouchableOpacity
                onPress={() => handleWeekShift('next')}
                accessibilityRole="button"
                accessibilityLabel="Week after"
                style={styles.arrow}
              >
                <ChevronRight size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.days}>
              {weekData.map((item) => {
                const isSelected = selectedDateKey === item.dateKey
                const words = item.isCompleted ? ', completed' : item.progress > 0 ? ', in progress' : ''
                return (
                  <TouchableOpacity
                    key={item.dateKey}
                    onPress={() => setSelectedDateKey(item.dateKey)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={`${formatDate(item.dateKey, 'weekday')}${words}`}
                    style={styles.day}
                  >
                    <Text style={[styles.dayName, { color: colors.textSecondary }]}>{item.day}</Text>
                    <View style={[styles.date, isSelected && { borderColor: colors.primary }]}>
                      <Text style={[styles.dateText, { color: item.dateKey > todayKey ? colors.textMuted : colors.textPrimary }]}>
                        {item.date}
                      </Text>
                    </View>
                    {/* As high with a mark as without, so nothing moves when the week arrives. */}
                    <View style={styles.mark}>
                      {item.isCompleted ? (
                        <Check size={16} color={colors.done} />
                      ) : item.progress > 0 ? (
                        <Clock size={14} color={colors.warning} />
                      ) : item.isToday ? (
                        <View style={[styles.today, { backgroundColor: colors.primary }]} />
                      ) : null}
                    </View>
                  </TouchableOpacity>
                )
              })}
            </View>

            <SectionHeader title={formatDate(selectedDateKey, 'weekday')} style={styles.dayHeader} />
            {isCalendarLoading ? (
              <SkeletonBox height={64} />
            ) : selectedSessions.length === 0 ? (
              <Text style={[styles.nothing, { color: colors.textSecondary }]}>No workouts logged on this day.</Text>
            ) : (
              selectedSessions.map((session, index) => (
                <LineRow
                  key={session.id}
                  left={session.completed ? <Check size={20} color={colors.done} /> : <Clock size={20} color={colors.warning} />}
                  title={session.workout_name?.trim() || 'Workout'}
                  detail={[session.completed ? 'Completed' : 'In progress', formatDuration(session.duration_minutes)]
                    .filter(Boolean)
                    .join(' · ')}
                  onPress={() => navigation.navigate('SessionDetail', { sessionId: String(session.id) })}
                  last={index === selectedSessions.length - 1}
                />
              ))
            )}
          </>
        )}

        {progressTab === 'metrics' &&
          (isMetricsLoading ? (
            <View style={styles.loading}>
              <SkeletonBox height={112} />
              <SkeletonBox height={112} />
              <SkeletonBox height={112} />
            </View>
          ) : (
            <>
              <MetricRow
                title="Strength Score"
                value={strengthScoreValue}
                subtitle={strengthScoreSubtitle}
                onPress={() => setStrengthModalOpen(true)}
              />
              <MetricRow
                title="Balance"
                value={balanceValue}
                subtitle={balanceSubtitle}
                onPress={() => setBalanceModalOpen(true)}
              />
              <MetricRow
                title="Weekly Progress"
                value={weeklyValue}
                subtitle={weeklySubtitle}
                onPress={() => setWeeklyModalOpen(true)}
              />
            </>
          ))}
      </ScrollView>

      <StrengthScoreModal
        visible={isStrengthModalOpen}
        onClose={() => setStrengthModalOpen(false)}
        onAddWeight={() => {
          setStrengthModalOpen(false)
          navigation.navigate('EditProfileSection', { section: 'about' })
        }}
      />
      <BalanceModal
        visible={isBalanceModalOpen}
        onClose={() => setBalanceModalOpen(false)}
      />
      <WeeklyProgressModal
        visible={isWeeklyModalOpen}
        onClose={() => setWeeklyModalOpen(false)}
      />
    </Page>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  tabs: { marginBottom: 12 },
  // The arrows' own room goes past the page's edge, so they stand in line with it.
  weekPicker: { flexDirection: 'row', alignItems: 'center', marginHorizontal: -10, marginBottom: 8 },
  arrow: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  weekLabel: { ...TYPE.name, flex: 1, textAlign: 'center' },
  days: { flexDirection: 'row' },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  dayName: { fontSize: 13, lineHeight: 18 },
  date: { width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  dateText: { ...TYPE.name, fontWeight: '700' },
  mark: { height: 18, alignItems: 'center', justifyContent: 'center' },
  today: { width: 6, height: 6, borderRadius: 3 },
  dayHeader: { marginBottom: 4 },
  nothing: TYPE.body,
  loading: { gap: 16, paddingTop: 12 },
  metric: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 18, borderBottomWidth: 1 },
  metricSub: { ...TYPE.second, marginTop: 2 },
})
