import { useEffect, useMemo, useRef, useState } from 'react'
import { AppState, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { Award, CheckCircle2, Clock, Dumbbell, Target, TrendingUp, Trophy } from 'lucide-react-native'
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
import { SCREEN } from '../../constants/layout'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { GradientText } from '../../components/ui/GradientText'
import { Button, BUTTON, useButtonContentColor } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorState } from '../../components/ui/ErrorState'
import { SectionLabel } from '../../components/ui/SectionLabel'
import { nextUp } from '../../lib/nextUp'
import { goodWorkoutFinished, wasGoodWorkout } from '../../lib/storeReview'
import type { AppScreenProps } from '../../navigation/types'

type Props = AppScreenProps<'WorkoutSummary'>

export function WorkoutSummaryScreen({ route, navigation }: Props) {
  const { sessionId, newPrs = [] } = route.params
  const { colors } = useTheme()
  const doneContentColor = useButtonContentColor('primary')
  const numericSessionId = Number(sessionId)
  const { data: sessionData, isLoading, isError, refetch } = useSession(numericSessionId)
  const weightUnit = useWeightUnit()

  const exercises: SessionExerciseDetail[] = (sessionData as any)?.exercises ?? []
  const duration = formatDuration(minutesBetween(sessionData?.performed_at, sessionData?.completed_at)) || 'N/A'

  const stats = useMemo(() => sessionTotals({ exercises }), [exercises])

  const visiblePrs = newPrs.filter((pr) => !(pr.pr_type === 'weight' && pr.new_best === 0))

  const { data: programs } = usePrograms()
  const next = nextUp(programs, sessionData?.workout_template_id)

  // The running week, Monday to Sunday like the Progress tab's calendar. The
  // metrics' "current week" is no help here: that one is the last full week.
  const [monday] = useState(() => formatCalendarDateKey(getWeekStartMonday(new Date())))
  const { data: week } = useCalendar(monday, addDaysToCalendarDateKey(monday, 6))
  const { data: user } = useProfile()
  const weekSoFar = getWeekSoFarMessage(
    workoutsThisWeek(week?.sessions ?? [], numericSessionId),
    user?.profile?.training_days_per_week
  )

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
      <SafeAreaView className="flex-1" style={{ backgroundColor: colors.bgBase }}>
        <View style={{ paddingHorizontal: SCREEN.paddingX, paddingTop: SCREEN.paddingTop }}>
          <SkeletonBox height={140} style={{ marginBottom: 16 }} />
          <SkeletonBox height={170} style={{ marginBottom: 16 }} />
          <SkeletonBox height={220} />
        </View>
      </SafeAreaView>
    )
  }

  if (isError || !sessionData) {
    return (
      <SafeAreaView className="flex-1" style={{ backgroundColor: colors.bgBase }}>
        <ErrorState message="Failed to load workout summary" onRetry={() => refetch()} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.bgBase }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: SCREEN.paddingX, paddingTop: 12, paddingBottom: SCREEN.paddingBottom }}
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center mb-6">
          <LinearGradient
            colors={[colors.primary, colors.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}
          >
            <Award size={36} color={colors.textButton} />
          </LinearGradient>
          <GradientText style={{ fontSize: 34, fontWeight: '800', marginBottom: 6 }}>Great Work!</GradientText>
          <Text style={{ fontSize: 16, color: colors.textSecondary }}>Workout completed successfully</Text>
          {weekSoFar && (
            // Holds its place until the week is known, so nothing moves when it is.
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginTop: 8, opacity: week ? 1 : 0 }}>
              {weekSoFar}
            </Text>
          )}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          <View className="rounded-2xl p-4 border" style={{ width: '48%', backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }}>
            <Clock size={18} color={colors.primary} style={{ marginBottom: 8 }} />
            <Text style={{ fontSize: 24, fontWeight: '700', color: colors.textPrimary }}>{duration}</Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>Duration</Text>
          </View>
          <View className="rounded-2xl p-4 border" style={{ width: '48%', backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }}>
            <Dumbbell size={18} color={colors.secondary} style={{ marginBottom: 8 }} />
            <Text style={{ fontSize: 24, fontWeight: '700', color: colors.textPrimary }}>{exercises.length}</Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>Exercises</Text>
          </View>
          <View className="rounded-2xl p-4 border" style={{ width: '48%', backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }}>
            <Target size={18} color={colors.primary} style={{ marginBottom: 8 }} />
            <Text style={{ fontSize: 24, fontWeight: '700', color: colors.textPrimary }}>{stats.totalSets}</Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>Total Sets</Text>
          </View>
          <View className="rounded-2xl p-4 border" style={{ width: '48%', backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }}>
            <TrendingUp size={18} color={colors.secondary} style={{ marginBottom: 8 }} />
            <Text style={{ fontSize: 24, fontWeight: '700', color: colors.textPrimary }}>
              {stats.hasWeighted ? formatWeight(stats.weightedVolume) : stats.bodyweightReps}
            </Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>
              {stats.hasWeighted ? `Volume (${weightUnit})` : 'Total Reps'}
            </Text>
          </View>
        </View>

        {stats.hasBodyweight && stats.hasWeighted && (
          <View className="rounded-2xl p-5 border mb-5" style={{ backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }}>
            <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 6 }}>Bodyweight Reps</Text>
            <Text style={{ fontSize: 30, fontWeight: '800', color: colors.textPrimary }}>{stats.bodyweightReps}</Text>
          </View>
        )}

        {next && (
          <Card style={{ marginBottom: 20 }}>
            <SectionLabel tone="muted" style={{ marginBottom: 6 }}>Next Up</SectionLabel>
            <Text style={{ fontSize: 17, fontWeight: '700', color: colors.textPrimary }}>{next.name}</Text>
            <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 2 }}>{next.meta}</Text>
          </Card>
        )}

        {visiblePrs.length > 0 && (
          <View className="mb-5">
            <View className="flex-row items-center gap-2 mb-3">
              <Trophy size={18} color={colors.primary} />
              <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary }}>New Personal Records</Text>
            </View>
            <View style={{ gap: 10 }}>
              {visiblePrs.map((pr) => (
                <View
                  key={`${pr.exercise_id}-${pr.pr_type}`}
                  className="rounded-xl p-4 border"
                  style={{ backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }}
                >
                  <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginBottom: 2 }}>{pr.exercise_name}</Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 4 }}>
                    {pr.pr_type === 'weight' ? 'Max weight' : 'Max reps'}
                    {pr.previous_best > 0 && (
                      <Text>
                        {' · was '}
                        {pr.pr_type === 'weight' ? `${formatWeight(pr.previous_best)} ${weightUnit}` : `${pr.previous_best} reps`}
                      </Text>
                    )}
                  </Text>
                  <View className="flex-row items-center justify-between">
                    <Text style={{ fontSize: 18, fontWeight: '800', color: colors.primary }}>
                      {pr.pr_type === 'weight' ? `${formatWeight(pr.new_best)} ${weightUnit}` : `${pr.new_best} reps`}
                    </Text>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: colors.done }}>NEW PR</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        <View className="mb-6">
          <Text style={{ fontSize: 20, fontWeight: '700', color: colors.textPrimary, marginBottom: 10 }}>Exercise Summary</Text>
          <View style={{ gap: 10 }}>
            {exercises.map((exercise, index) => {
              const loggedSets = exercise.logged_sets ?? []
              const isBodyweight = exercise.session_exercise.progression_mode === 'total_reps'
              const totalReps = loggedSets.reduce((sum: number, set: SetLogResource) => sum + set.reps, 0)
              const bestSet = loggedSets.reduce<SetLogResource | null>((best, current) => {
                if (!best) return current
                return current.weight * current.reps > best.weight * best.reps ? current : best
              }, null)
              const volume = loggedSets.reduce((sum: number, set: SetLogResource) => sum + set.weight * set.reps, 0)

              return (
                <View key={exercise.session_exercise.id} className="rounded-xl p-4 border" style={{ backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }}>
                  <View className="flex-row items-start justify-between">
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginBottom: 2 }}>
                        {index + 1}. {exercise.session_exercise.exercise?.name ?? 'Exercise'}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                        {loggedSets.length} set{loggedSets.length === 1 ? '' : 's'} completed
                      </Text>
                    </View>
                    {isBodyweight ? (
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>{totalReps} reps</Text>
                    ) : (
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>
                        {bestSet ? `${formatWeight(bestSet.weight)} ${weightUnit} × ${bestSet.reps}` : 'No sets'}
                      </Text>
                    )}
                  </View>
                  {!isBodyweight && volume > 0 && (
                    <View className="flex-row items-center justify-between mt-3 pt-3" style={{ borderTopWidth: 1, borderTopColor: colors.borderSubtle }}>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>Volume</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>{formatWeight(volume)} {weightUnit}</Text>
                    </View>
                  )}
                </View>
              )
            })}
          </View>
        </View>

        <Button
          label="Done"
          variant="primary"
          icon={<CheckCircle2 size={BUTTON.md.icon} color={doneContentColor} />}
          onPress={handleDone}
        />
      </ScrollView>
    </SafeAreaView>
  )
}
