import { useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import {
  allowsWeightLogging,
  bestValue,
  chartPoints,
  currentValue,
  formatDate,
  formatSignedPercent,
  progressPercentage,
  recentSessions,
  useExerciseHistory,
  useWeightUnit,
} from '@fit-nation/shared'
import type { ExerciseResource } from '@fit-nation/shared'
import { EmptyState } from '../ui/EmptyState'
import { Figure } from '../ui/Figure'
import { LineRow } from '../ui/LineRow'
import { SectionHeader } from '../ui/SectionHeader'
import { SkeletonBox } from '../ui/SkeletonBox'
import { WordTabs } from '../ui/WordTabs'
import { HistoryChart } from './HistoryChart'

type ChartMode = 'weight' | 'volume'

/** How someone's sets of an exercise went, from session to session. */
export function ExerciseHistory({ exercise }: { exercise: ExerciseResource | undefined }) {
  const weightUnit = useWeightUnit()
  const [chartMode, setChartMode] = useState<ChartMode>('weight')
  const { data: history, isLoading } = useExerciseHistory(exercise?.id ?? 0, undefined, { enabled: !!exercise?.id })
  const allowWeightLogging = allowsWeightLogging(exercise)

  // Derived once, in packages/shared (0031 #5); this only formats.
  const view = useMemo(() => ({ allowWeightLogging, chartMode }), [allowWeightLogging, chartMode])
  const points = useMemo(() => chartPoints(history, view).map((p) => ({ value: p.value, label: formatDate(p.date) })), [history, view])
  const sessions = useMemo(() => recentSessions(history), [history])
  const unit = allowWeightLogging ? weightUnit : 'reps'
  const current = currentValue(history, view)
  const best = bestValue(history, view)

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <SkeletonBox height={60} />
        <SkeletonBox height={180} />
        <SkeletonBox height={80} />
      </View>
    )
  }

  if (!history?.performance_data?.length) {
    return (
      <View style={styles.nothing}>
        <EmptyState variant="inline" title="Nothing logged yet" description="Complete a set of this exercise to see your history here." />
      </View>
    )
  }

  return (
    <>
      <SectionHeader title="Performance History" />
      {/* Without a weight there is only one way to look at it */}
      {allowWeightLogging && (
        <WordTabs
          tabs={[
            { id: 'weight', label: `Weight (${weightUnit})` },
            { id: 'volume', label: 'Volume' },
          ]}
          active={chartMode}
          onChange={setChartMode}
          style={styles.modes}
        />
      )}
      <View style={styles.figures}>
        <Figure size="small" label="Current" value={current == null ? '—' : String(current)} unit={current == null ? undefined : unit} style={styles.figure} />
        <Figure size="small" label="Best" value={best == null ? '—' : String(best)} unit={best == null ? undefined : unit} style={styles.figure} />
        <Figure size="small" label="Progress" value={formatSignedPercent(progressPercentage(history, view))} style={styles.figure} />
      </View>

      {points.length > 1 && <HistoryChart points={points} unit={unit} />}

      <SectionHeader title="Recent Sessions" style={styles.sessions} />
      {sessions.map((session, index) => (
        <LineRow
          key={`${session.session_id}-${session.date}`}
          title={formatDate(session.date)}
          detail={
            allowWeightLogging
              ? chartMode === 'weight'
                ? `${session.weight} ${weightUnit} best · ${session.sets} sets`
                : `${session.volume} ${weightUnit} volume · ${session.sets} sets`
              : `${session.best_set_reps} reps (best set) · ${session.sets} sets`
          }
          right={allowWeightLogging ? `${chartMode === 'weight' ? session.weight : session.volume} ${weightUnit}` : `${session.reps} total reps`}
          last={index === sessions.length - 1}
        />
      ))}
    </>
  )
}

const styles = StyleSheet.create({
  loading: { gap: 16, marginTop: 24 },
  nothing: { marginTop: 24 },
  modes: { marginTop: -8, marginBottom: 12 },
  figures: { flexDirection: 'row', gap: 12 },
  figure: { flex: 1 },
  sessions: { marginTop: 20 },
})
