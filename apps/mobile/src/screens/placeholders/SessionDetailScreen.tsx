import { useMemo, useState } from 'react'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Minus,
  X,
} from 'lucide-react-native'
import {
  exerciseTotals,
  formatDate,
  formatTime,
  formatVolumeFull,
  formatWeight,
  sessionTotals,
  summarizeSets,
  useSession,
  useTemplate,
  useWeightUnit,
  volumeComparison,
  volumeComparisonParts,
} from '@fit-nation/shared'
import { useStartWorkout } from '../../hooks/useStartWorkout'
import { useTheme } from '../../context/ThemeContext'
import { SCREEN } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Figure } from '../../components/ui/Figure'
import { Page } from '../../components/ui/Page'
import { PageFooter } from '../../components/ui/PageFooter'
import { PageTitle, ScreenBar } from '../../components/ui/ScreenHeader'
import { SectionHeader } from '../../components/ui/SectionHeader'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { ExerciseRow, EXERCISE_ROW } from '../../components/exercises/ExerciseRow'
import { showToast } from '../../lib/toast'
import type { AppScreenProps } from '../../navigation/types'
import type { SessionExerciseDetail, SetLogResource } from '@fit-nation/shared'

type Props = AppScreenProps<'SessionDetail'>

type SessionState = 'completed' | 'active' | 'cancelled'

/**
 * A finished (or running) session at a glance: the workout, when it happened,
 * its totals and how they compare with last time, then one collapsible row per
 * exercise. Repeat starts the same template again (spec 0037).
 */
export function SessionDetailScreen({ route, navigation }: Props) {
  const { sessionId } = route.params
  const { colors } = useTheme()
  const numericSessionId = Number(sessionId)

  const { data: session, isLoading, isError, refetch } = useSession(numericSessionId)
  const { data: template } = useTemplate(session?.workout_template_id ?? 0)
  const startSession = useStartWorkout()
  const unit = useWeightUnit()
  const [expanded, setExpanded] = useState<Record<number, boolean>>({})

  const exercises: SessionExerciseDetail[] = session?.exercises ?? []
  const totals = useMemo(() => sessionTotals({ exercises }), [exercises])
  const comparison = useMemo(
    () => volumeComparison(exercises, session?.performed_at),
    [exercises, session?.performed_at]
  )

  const bar = (
    <View style={styles.bar}>
      <ScreenBar onBack={() => navigation.goBack()} />
    </View>
  )

  if (isLoading) {
    return (
      <Page>
        {bar}
        <View style={[styles.content, styles.loading]}>
          <SkeletonBox height={84} />
          <SkeletonBox height={56} />
          <SkeletonBox height={320} />
        </View>
      </Page>
    )
  }

  if (isError || !session) {
    return (
      <Page>
        {bar}
        <ErrorState what="this workout" onRetry={() => refetch()} />
      </Page>
    )
  }

  const state: SessionState = session.completed_at
    ? 'completed'
    : session.status === 'cancelled'
      ? 'cancelled'
      : 'active'
  const name = template?.name ?? (session.is_auto_generated ? 'Generated workout' : 'Workout session')
  const dateLine = session.performed_at
    ? `${formatDate(session.performed_at, 'weekday')} · ${formatTime(session.performed_at)}`
    : 'Not started yet'

  const status = {
    completed: { label: 'Completed', color: colors.done, Icon: Check },
    active: { label: 'In progress', color: colors.warning, Icon: Clock },
    cancelled: { label: 'Cancelled', color: colors.textMuted, Icon: X },
  }[state]

  const stats: Array<{ value: string; unit?: string; label: string }> = [
    totals.hasWeighted
      ? { value: formatVolumeFull(totals.weightedVolume), unit, label: 'Total volume' }
      : { value: String(totals.bodyweightReps), label: 'Total reps' },
    { value: String(totals.exercisesCount), label: 'Exercises' },
    { value: String(totals.totalSets), label: 'Sets' },
  ]

  const canRepeat = session.workout_template_id != null
  const isActive = state === 'active'

  async function handleRepeat() {
    if (session?.workout_template_id == null) return
    try {
      const response = await startSession.mutateAsync(session.workout_template_id)
      const started = (response as any)?.data?.session || (response as any)?.data
      if (started?.id) {
        if (!started.performed_at) {
          navigation.navigate('WorkoutPreview', { sessionId: String(started.id) })
        } else {
          navigation.navigate('WorkoutSession', { sessionId: String(started.id) })
        }
      }
    } catch (e: any) {
      showToast(e?.message || "Couldn't start the workout. Check your connection and try again.", 'error')
    }
  }

  return (
    <Page>
      {bar}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageTitle title={name} />
        <View style={styles.status}>
          <status.Icon size={16} color={status.color} />
          <Text style={[styles.line, { color: colors.textSecondary }]}>{status.label}</Text>
        </View>
        <Text style={[styles.line, { color: colors.textSecondary }]}>{dateLine}</Text>

        <View style={styles.stats}>
          {stats.map((stat) => (
            <Figure key={stat.label} size="small" value={stat.value} unit={stat.unit} label={stat.label} />
          ))}
        </View>

        {comparison && <ComparisonLine parts={volumeComparisonParts(comparison)} />}

        {exercises.length > 0 ? (
          <View style={styles.exercises}>
            {exercises.map((detail) => {
              const se = detail.session_exercise
              return (
                <SessionExerciseRow
                  key={se.id}
                  detail={detail}
                  unit={unit}
                  expanded={!!expanded[se.id]}
                  onToggle={() => setExpanded((prev) => ({ ...prev, [se.id]: !prev[se.id] }))}
                  onOpen={
                    se.exercise?.name
                      ? () => navigation.navigate('ExerciseDetail', { exerciseName: se.exercise!.name })
                      : undefined
                  }
                />
              )
            })}
          </View>
        ) : (
          <View style={styles.exercises}>
            <EmptyState variant="inline" title="No exercises" />
          </View>
        )}

        {!!session.notes && (
          <>
            <SectionHeader title="Notes" style={styles.notes} />
            <Text style={[styles.line, { color: colors.textSecondary }]}>{session.notes}</Text>
          </>
        )}
      </ScrollView>

      {/* Only when there is something to do with the session */}
      {(isActive || canRepeat) && (
        <PageFooter>
          {isActive ? (
            <Button label="Continue Session" variant="accent" onPress={() => navigation.navigate('WorkoutSession', { sessionId })} />
          ) : (
            <Button
              label="Repeat This Session"
              variant="secondary"
              loading={startSession.isPending}
              disabled={startSession.isPending}
              onPress={handleRepeat}
            />
          )}
        </PageFooter>
      )}
    </Page>
  )
}

function ComparisonLine({ parts }: { parts: ReturnType<typeof volumeComparisonParts> }) {
  const { colors } = useTheme()
  const accent = parts.direction === 'up' ? colors.primary : colors.textSecondary
  const Icon = parts.direction === 'up' ? ArrowUp : parts.direction === 'down' ? ArrowDown : Minus
  return (
    <View style={styles.compare}>
      <Icon size={18} strokeWidth={2.5} color={accent} />
      <Text style={[styles.compareText, { color: colors.textSecondary }]}>
        {parts.percent ? <Text style={[styles.percent, { color: accent }]}>{parts.percent} </Text> : null}
        {parts.text}
      </Text>
    </View>
  )
}

interface SessionExerciseRowProps {
  detail: SessionExerciseDetail
  unit: string
  expanded: boolean
  onToggle: () => void
  onOpen?: () => void
}

/** One exercise: the standard row summarises its sets; tapping it lists them below. */
function SessionExerciseRow({ detail, unit, expanded, onToggle, onOpen }: SessionExerciseRowProps) {
  const { colors } = useTheme()
  const se = detail.session_exercise
  const weighted = se.progression_mode === 'double_progression'
  const sets = detail.logged_sets ?? []
  const totals = exerciseTotals(detail)
  const Chevron = expanded ? ChevronUp : ChevronDown

  return (
    <View style={[styles.exercise, { borderBottomColor: colors.borderSubtle }]}>
      <ExerciseRow
        name={se.exercise?.name ?? 'Unknown exercise'}
        image={se.exercise?.image}
        meta={summarizeSets(sets, { weighted, unit })}
        onPress={onToggle}
        accessibilityState={{ expanded }}
        right={
          <>
            {sets.length > 0 && (
              <Text style={[styles.amount, { color: colors.textPrimary }]}>
                {weighted ? `${formatVolumeFull(totals.volume)} ${unit}` : `${totals.reps} reps`}
              </Text>
            )}
            <Chevron size={20} color={colors.textMuted} />
          </>
        }
      />

      {expanded && (
        <View style={styles.sets}>
          {sets.map((set: SetLogResource) => (
            <View key={set.id} style={[styles.set, { borderBottomColor: colors.borderSubtle }]}>
              <Text style={[styles.setLabel, { color: colors.textSecondary }]}>Set {set.set_number}</Text>
              <Text style={[styles.setValue, { color: colors.textPrimary }]}>
                {weighted && (
                  <>
                    {formatWeight(set.weight)}
                    <Text style={[styles.setUnit, { color: colors.textSecondary }]}> {unit} × </Text>
                  </>
                )}
                {set.reps}
                <Text style={[styles.setUnit, { color: colors.textSecondary }]}> reps</Text>
              </Text>
              {weighted && (
                <Text style={[styles.setUnit, { color: colors.textMuted }]}>
                  {formatVolumeFull(set.weight * set.reps)} {unit}
                </Text>
              )}
            </View>
          ))}
          {sets.length === 0 && <Text style={[styles.setLabel, { color: colors.textMuted }]}>No sets logged</Text>}
          {onOpen && (
            <TouchableOpacity onPress={onOpen} accessibilityRole="link" activeOpacity={0.7} style={styles.open}>
              <Text style={[styles.openText, { color: colors.textPrimary }]}>View exercise</Text>
              <ChevronRight size={16} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: SCREEN.paddingX },
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
  loading: { gap: 20, paddingTop: 16 },

  status: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -10 },
  line: TYPE.body,
  stats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16, rowGap: 14, marginTop: 22, paddingRight: 8 },
  compare: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16 },
  compareText: { ...TYPE.second, flex: 1 },
  percent: { fontWeight: '700' },

  exercises: { marginTop: 16 },
  exercise: { borderBottomWidth: 1, paddingVertical: 10 },
  amount: { ...TYPE.name, fontWeight: '700', fontVariant: ['tabular-nums'] },
  // In line with the exercise's name.
  sets: { paddingLeft: EXERCISE_ROW.thumb + EXERCISE_ROW.gap, paddingTop: 4 },
  set: { flexDirection: 'row', alignItems: 'center', minHeight: 40, borderBottomWidth: 1 },
  setLabel: { ...TYPE.second, minWidth: 56 },
  setValue: { ...TYPE.name, flex: 1, fontWeight: '700' },
  setUnit: { ...TYPE.second, fontWeight: '400' },
  open: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
  openText: { fontSize: 15, fontWeight: '600' },
  notes: { marginBottom: 4 },
})
