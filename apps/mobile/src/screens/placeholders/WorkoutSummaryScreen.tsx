import { useEffect, useMemo, useRef, useState } from 'react'
import { AppState, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Trophy } from 'lucide-react-native'
import {
  useCalendar,
  useProfile,
  usePrograms,
  useSession,
  useWeightUnit,
  addDaysToCalendarDateKey,
  formatCalendarDateKey,
  formatDuration,
  formatWeight,
  getWeekSoFarMessage,
  getWeekStartMonday,
  minutesBetween,
  sessionTotals,
  workoutsThisWeek,
} from '@fit-nation/shared'
import type { SessionExerciseDetail, SetLogResource } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { SCREEN, SECTION_GAP } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { Big, Key } from '../../components/ui/Big'
import { Button } from '../../components/ui/Button'
import { ErrorState } from '../../components/ui/ErrorState'
import { Figure } from '../../components/ui/Figure'
import { LineRow } from '../../components/ui/LineRow'
import { Page } from '../../components/ui/Page'
import { PageFooter } from '../../components/ui/PageFooter'
import { SectionHeader } from '../../components/ui/SectionHeader'
import { SectionLabel } from '../../components/ui/SectionLabel'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { WeekDots } from '../../components/ui/WeekDots'
import { nextUp } from '../../lib/nextUp'
import { planWeekOf } from '../../lib/planWeek'
import { goodWorkoutFinished, wasGoodWorkout } from '../../lib/storeReview'
import type { AppScreenProps } from '../../navigation/types'

type Props = AppScreenProps<'WorkoutSummary'>

export function WorkoutSummaryScreen({ route, navigation }: Props) {
  const { sessionId, newPrs = [] } = route.params
  const { colors } = useTheme()
  const numericSessionId = Number(sessionId)
  const { data: sessionData, isLoading, refetch } = useSession(numericSessionId)
  const weightUnit = useWeightUnit()

  const exercises: SessionExerciseDetail[] = (sessionData as any)?.exercises ?? []
  const duration = formatDuration(minutesBetween(sessionData?.performed_at, sessionData?.completed_at)) || 'N/A'

  const stats = useMemo(() => sessionTotals({ exercises }), [exercises])

  const visiblePrs = newPrs.filter((pr) => !(pr.pr_type === 'weight' && pr.new_best === 0))

  const { data: programs, isLoading: areProgramsLoading } = usePrograms()
  const next = nextUp(programs, sessionData?.workout_template_id)

  // A workout of the plan counts in the plan's own week, the one Home shows.
  const planWeek = planWeekOf(programs, sessionData?.workout_template_id)

  // Any other: the running week, Monday to Sunday like the Progress tab's calendar. The
  // metrics' "current week" is no help here: that one is the last full week.
  const [monday] = useState(() => formatCalendarDateKey(getWeekStartMonday(new Date())))
  const { data: week } = useCalendar(monday, addDaysToCalendarDateKey(monday, 6))
  const { data: user } = useProfile()
  const daysPerWeek = user?.profile?.training_days_per_week
  const doneThisWeek = workoutsThisWeek(week?.sessions ?? [], numericSessionId)
  const weekSoFar = planWeek
    ? { done: planWeek.done, goal: planWeek.total, words: planWeek.words }
    : { done: doneThisWeek, goal: daysPerWeek, words: getWeekSoFarMessage(doneThisWeek, daysPerWeek) }
  const isWeekKnown = !!planWeek || (!areProgramsLoading && !!week)

  // This screen opens once per finished workout, so it is where they count.
  const countedRef = useRef(false)
  const mountedRef = useRef(true)
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])
  useEffect(() => {
    if (!sessionData || countedRef.current) return
    countedRef.current = true
    const plannedSets = exercises.reduce((sum, exercise) => sum + (exercise.session_exercise.target_sets ?? 0), 0)
    if (wasGoodWorkout(stats.totalSets, plannedSets)) {
      void goodWorkoutFinished(() => mountedRef.current && AppState.currentState === 'active')
    }
  }, [sessionData, exercises, stats.totalSets])

  const handleDone = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Tabs', params: { screen: 'Dashboard' } }],
    })
  }

  if (isLoading) {
    return (
      <Page>
        <View style={[styles.content, styles.loading]}>
          <SkeletonBox height={80} />
          <SkeletonBox height={150} />
          <SkeletonBox height={220} />
        </View>
      </Page>
    )
  }

  if (!sessionData) {
    return (
      <Page>
        <ErrorState what="your summary" onRetry={() => refetch()} />
        <PageFooter>
          <Button label="Go Home" variant="secondary" onPress={handleDone} />
        </PageFooter>
      </Page>
    )
  }

  return (
    <Page>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Big style={styles.great}>
          Great <Key>Work!</Key>
        </Big>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>Workout completed successfully</Text>
        {weekSoFar.words && (
          // Holds its place until the week is known, so nothing moves when it is.
          <View style={[styles.week, !isWeekKnown && styles.hidden]}>
            <WeekDots done={weekSoFar.done} goal={weekSoFar.goal} words={weekSoFar.words} />
          </View>
        )}

        <View style={styles.figures}>
          <Figure style={styles.half} value={duration} label="Duration" />
          <Figure style={styles.half} value={String(stats.exercisesCount)} label="Exercises" />
          <Figure style={styles.half} value={String(stats.totalSets)} label="Total Sets" />
          <Figure
            style={styles.half}
            value={stats.hasWeighted ? formatWeight(stats.weightedVolume) : String(stats.bodyweightReps)}
            label={stats.hasWeighted ? `Volume (${weightUnit})` : 'Total Reps'}
          />
          {stats.hasBodyweight && stats.hasWeighted && (
            <Figure style={styles.half} value={String(stats.bodyweightReps)} label="Bodyweight Reps" />
          )}
        </View>

        {next && (
          <View style={styles.next}>
            <SectionLabel style={styles.nextLabel}>Next Up</SectionLabel>
            <Text style={[styles.nextName, { color: colors.textPrimary }]}>{next.name}</Text>
            <Text style={[styles.sub, { color: colors.textSecondary }]}>{next.meta}</Text>
          </View>
        )}

        {visiblePrs.length > 0 && (
          <>
            <SectionHeader title="New Personal Records" style={styles.header} />
            {visiblePrs.map((pr) => {
              const amount = (value: number) => (pr.pr_type === 'weight' ? `${formatWeight(value)} ${weightUnit}` : `${value} reps`)
              return (
                <LineRow
                  key={`${pr.exercise_id}-${pr.pr_type}`}
                  left={<Trophy size={20} color={colors.done} />}
                  title={pr.exercise_name}
                  detail={`${pr.pr_type === 'weight' ? 'Max weight' : 'Max reps'}${pr.previous_best > 0 ? ` · was ${amount(pr.previous_best)}` : ''}`}
                  right={
                    <View style={styles.record}>
                      <Text style={[styles.best, { color: colors.textPrimary }]}>{amount(pr.new_best)}</Text>
                      <Text style={[styles.newPr, { color: colors.done }]}>NEW PR</Text>
                    </View>
                  }
                />
              )
            })}
          </>
        )}

        <SectionHeader title="Exercise Summary" style={styles.header} />
        {exercises.map((exercise, index) => {
          const loggedSets = exercise.logged_sets ?? []
          const isBodyweight = exercise.session_exercise.progression_mode === 'total_reps'
          const totalReps = loggedSets.reduce((sum: number, set: SetLogResource) => sum + set.reps, 0)
          const bestSet = loggedSets.reduce<SetLogResource | null>((best, current) => {
            if (!best) return current
            return current.weight * current.reps > best.weight * best.reps ? current : best
          }, null)
          const volume = loggedSets.reduce((sum: number, set: SetLogResource) => sum + set.weight * set.reps, 0)
          const sets = `${loggedSets.length} set${loggedSets.length === 1 ? '' : 's'} completed`
          const best = !bestSet ? null : isBodyweight ? `${totalReps} reps` : `${formatWeight(bestSet.weight)} ${weightUnit} × ${bestSet.reps}`

          return (
            <LineRow
              key={exercise.session_exercise.id}
              title={`${index + 1}. ${exercise.session_exercise.exercise?.name ?? 'Exercise'}`}
              detail={!isBodyweight && volume > 0 ? `${sets} · Volume ${formatWeight(volume)} ${weightUnit}` : sets}
              right={best ?? <Text style={[styles.none, { color: colors.textMuted }]}>No sets</Text>}
              last={index === exercises.length - 1}
            />
          )
        })}
      </ScrollView>
      <PageFooter>
        <Button label="Done" onPress={handleDone} />
      </PageFooter>
    </Page>
  )
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: SCREEN.paddingX, paddingTop: SCREEN.paddingTop, paddingBottom: SCREEN.paddingBottom },
  loading: { gap: 20 },
  great: { fontSize: 34, lineHeight: 42 },
  sub: { ...TYPE.body, marginTop: 2 },
  week: { marginTop: 14 },
  hidden: { opacity: 0 },
  figures: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 22, marginTop: SECTION_GAP + 4 },
  half: { width: '50%', paddingRight: 8 },
  next: { marginTop: SECTION_GAP + 8 },
  nextLabel: { marginBottom: 2 },
  nextName: TYPE.mid,
  header: { marginBottom: 4 },
  record: { alignItems: 'flex-end' },
  best: { ...TYPE.name, fontWeight: '700' },
  newPr: { fontSize: 12, lineHeight: 18, fontWeight: '700' },
  none: TYPE.name,
})
