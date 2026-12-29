import { useMemo, useState } from 'react'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Check, ChevronDown, ChevronRight, ChevronUp } from 'lucide-react-native'
import { estimateWorkoutDuration, useProgram } from '@fit-nation/shared'
import { useProgramAlreadyHere } from '../../hooks/useAlreadyHere'
import { useStartWorkout } from '../../hooks/useStartWorkout'
import type { ProgramResource, WorkoutTemplateResource } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { SCREEN } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { WeekBar } from '../../components/plans/WeekBar'
import { Button } from '../../components/ui/Button'
import { Cover } from '../../components/ui/Cover'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Page } from '../../components/ui/Page'
import { PageTitle, ScreenBar } from '../../components/ui/ScreenHeader'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { showToast } from '../../lib/toast'
import {
  groupProgramWeeks,
  isWorkoutCompleted,
  programMetaLine,
  weekSummary,
  workoutMetaLine,
  type ProgramWeek,
} from '../../lib/programOverview'
import type { AppScreenProps } from '../../navigation/types'

type Props = AppScreenProps<'ProgramDetail'>

interface DayRowProps {
  workout: WorkoutTemplateResource
  dayNumber: number
  /** The program's next workout: "Next up", and the Start button under it. */
  isNext: boolean
  starting: boolean
  onPress: () => void
  onStart?: () => void
}

/** One day of a week: done, next, or still to come. */
function DayRow({ workout, dayNumber, isNext, starting, onPress, onStart }: DayRowProps) {
  const { colors } = useTheme()
  const completed = isWorkoutCompleted(workout)
  const exercises = workout.exercises ?? []
  const meta = workoutMetaLine(exercises.length, estimateWorkoutDuration(exercises))
  const label = isNext ? `Day ${dayNumber} · Next up` : completed ? `Day ${dayNumber} · Done` : `Day ${dayNumber}`
  const tone = isNext ? colors.primary : completed ? colors.done : colors.textSecondary

  return (
    <View>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${workout.name}, ${meta}`}
        style={styles.day}
      >
        <View style={[styles.mark, { borderColor: isNext || completed ? tone : colors.border }]}>
          {completed && !isNext && <Check size={15} color={colors.done} />}
        </View>
        <View style={styles.words}>
          <Text style={[styles.second, { color: tone }]}>{label}</Text>
          <Text style={[styles.dayName, { color: colors.textPrimary }]}>{workout.name}</Text>
          <Text style={[styles.second, { color: colors.textSecondary }]}>{meta}</Text>
        </View>
        <ChevronRight size={20} color={colors.textMuted} />
      </TouchableOpacity>
      {isNext && onStart && <Button label="Start Workout" loading={starting} onPress={onStart} style={styles.start} />}
    </View>
  )
}

interface WeekRowProps {
  week: ProgramWeek
  expanded: boolean
  /** The current week is always open; every other week folds down to one line. */
  collapsible: boolean
  onToggle: () => void
  nextWorkoutId: number | null
  starting: boolean
  onWorkoutPress: (workout: WorkoutTemplateResource) => void
  onStart: (workout: WorkoutTemplateResource) => void
}

function WeekRow({ week, expanded, collapsible, onToggle, nextWorkoutId, starting, onWorkoutPress, onStart }: WeekRowProps) {
  const { colors } = useTheme()
  const Chevron = expanded ? ChevronUp : ChevronDown

  return (
    <View style={[styles.week, { borderBottomColor: colors.borderSubtle }]}>
      <TouchableOpacity
        onPress={onToggle}
        disabled={!collapsible}
        activeOpacity={0.7}
        accessibilityRole={collapsible ? 'button' : undefined}
        accessibilityState={collapsible ? { expanded } : undefined}
        style={styles.weekHead}
      >
        <View style={styles.words}>
          <Text style={[styles.weekName, { color: colors.textPrimary }]}>Week {week.weekNumber}</Text>
          <Text numberOfLines={2} style={[styles.second, { color: colors.textSecondary }]}>
            {weekSummary(week)}
          </Text>
        </View>
        {week.status === 'current' && <Text style={[styles.status, { color: colors.primary }]}>Current</Text>}
        {week.status === 'done' && <Text style={[styles.status, { color: colors.done }]}>Done</Text>}
        {collapsible && <Chevron size={20} color={colors.textMuted} />}
      </TouchableOpacity>

      {expanded && (
        <View style={styles.days}>
          {week.workouts.map((workout, index) => {
            const isNext = workout.id === nextWorkoutId
            return (
              <DayRow
                key={workout.id}
                workout={workout}
                dayNumber={index + 1}
                isNext={isNext}
                starting={isNext && starting}
                onPress={() => onWorkoutPress(workout)}
                onStart={isNext ? () => onStart(workout) : undefined}
              />
            )
          })}
        </View>
      )}
    </View>
  )
}

export function ProgramDetailScreen({ route, navigation }: Props) {
  const { programId } = route.params
  const { colors } = useTheme()
  const { data: program, isError, refetch } = useProgram(programId)
  const known = useProgramAlreadyHere(programId)
  const startSession = useStartWorkout()
  /** Weeks the user has opened or closed by hand; anything else falls back to the default. */
  const [toggled, setToggled] = useState<Record<number, boolean>>({})

  const prog = (program ?? known ?? null) as ProgramResource | null
  const weeks = useMemo(() => (prog ? groupProgramWeeks(prog) : []), [prog])
  const hasCurrentWeek = weeks.some((week) => week.status === 'current')
  const nextWorkoutId = prog?.is_active ? prog.next_workout?.id ?? null : null

  // The current week is always open. Without one (a program that isn't
  // running yet) the first week opens so the screen isn't just headings.
  function isExpanded(week: ProgramWeek, index: number): boolean {
    if (week.status === 'current') return true
    return toggled[week.weekNumber] ?? (!hasCurrentWeek && index === 0)
  }

  function handleWorkoutPress(workout: WorkoutTemplateResource) {
    if (workout.last_completed_session_id != null) {
      navigation.navigate('SessionDetail', { sessionId: String(workout.last_completed_session_id) })
      return
    }
    navigation.navigate('ManageExercises', { templateId: workout.id })
  }

  // Same route the dashboard's START WORKOUT takes: a session that hasn't been
  // performed yet is previewed first, a resumed one goes straight in.
  async function handleStart(workout: WorkoutTemplateResource) {
    if (startSession.isPending) return
    try {
      const response = await startSession.mutateAsync(workout.id)
      const session = response.data
      if (!session?.id) return
      if (!session.performed_at) {
        navigation.navigate('WorkoutPreview', { sessionId: String(session.id) })
      } else {
        navigation.navigate('WorkoutSession', { sessionId: String(session.id) })
      }
    } catch (e) {
      console.error('Failed to start workout', e)
      showToast("Couldn't start the workout. Check your connection and try again.", 'error')
    }
  }

  const bar = (
    <View style={styles.bar}>
      <ScreenBar closes onBack={() => navigation.goBack()} />
    </View>
  )

  if (!prog && !isError) {
    return (
      <Page>
        {bar}
        <View style={[styles.content, styles.loading]}>
          <SkeletonBox height={110} />
          <SkeletonBox height={280} />
          <SkeletonBox height={62} />
          <SkeletonBox height={62} />
        </View>
      </Page>
    )
  }

  if (!prog) {
    return (
      <Page>
        {bar}
        <ErrorState what="this program" onRetry={() => refetch()} />
      </Page>
    )
  }

  return (
    <Page>
      {bar}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageTitle title={prog.name} subtitle={prog.description} titleLines={3} />
        <Cover uri={prog.cover_image} />
        {prog.is_active && weeks.length > 0 && <WeekBar weeks={weeks} />}
        <Text style={[styles.meta, { color: colors.textSecondary }]}>{programMetaLine(prog, weeks)}</Text>

        {weeks.length === 0 ? (
          <EmptyState title="No workouts scheduled" description="This program doesn't have any workouts yet." />
        ) : (
          weeks.map((week, index) => {
            const expanded = isExpanded(week, index)
            return (
              <WeekRow
                key={week.weekNumber}
                week={week}
                expanded={expanded}
                collapsible={week.status !== 'current'}
                onToggle={() => setToggled((prev) => ({ ...prev, [week.weekNumber]: !expanded }))}
                nextWorkoutId={nextWorkoutId}
                starting={startSession.isPending}
                onWorkoutPress={handleWorkoutPress}
                onStart={handleStart}
              />
            )
          })
        )}
      </ScrollView>
    </Page>
  )
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: SCREEN.paddingX },
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  loading: { gap: 14, paddingTop: 16 },
  meta: { ...TYPE.label, marginTop: 12, marginBottom: 6 },
  second: TYPE.second,
  words: { flex: 1, minWidth: 0 },

  week: { borderBottomWidth: 1 },
  weekHead: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingVertical: 10 },
  weekName: TYPE.mid,
  status: { fontSize: 14, fontWeight: '600' },
  days: { paddingBottom: 12 },
  day: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  mark: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dayName: { ...TYPE.name, marginTop: 1 },
  start: { marginTop: 6, marginBottom: 12 },
})
