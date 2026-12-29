import { StyleSheet, Text, View } from 'react-native'
import { formatDate, formatWeight } from '@fit-nation/shared'
import type { SetLogResource, WeightUnit } from '@fit-nation/shared'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { SectionLabel } from '../ui/SectionLabel'
import { lastSessionSummary, type LastSessionTargets, type SetVerdict } from './lastSession'

/**
 * What happened last time on this exercise, under the sets: each set with
 * its verdict against the rep range, then the target, the rep total and the
 * volume. The numbers are lastSessionSummary(); this only draws them.
 */
interface LastSessionCardProps extends LastSessionTargets {
  sets: SetLogResource[]
  weightUnit: WeightUnit
}

export function LastSessionCard({ sets, weightUnit, ...targets }: LastSessionCardProps) {
  const { colors } = useTheme()
  const summary = lastSessionSummary(sets, targets)
  const toneOf = (v: SetVerdict) => (v.kind === 'below' ? colors.warning : colors.success)

  const footerLeft = [summary.targetLabel, `${summary.totalReps} reps total`].filter(Boolean).join(' · ')

  return (
    <View>
      <View style={styles.header}>
        <SectionLabel style={styles.headerLabel}>Last session</SectionLabel>
        {summary.date && (
          <Text style={[styles.caption, { color: colors.textSecondary }]}>{formatDate(summary.date, 'weekdayShort')}</Text>
        )}
      </View>

      {summary.rows.map((row) => (
        <View
          key={row.setNumber}
          style={[styles.row, { borderBottomColor: colors.border }]}
        >
          <Text style={[styles.setLabel, { color: colors.textSecondary }]}>Set {row.setNumber}</Text>
          <View style={styles.values}>
            {targets.weighted && (
              <>
                <Text style={[styles.value, { color: colors.textPrimary }]}>{formatWeight(row.weight)}</Text>
                <Text style={[styles.unit, { color: colors.textMuted }]}>{weightUnit}</Text>
                <Text style={[styles.unit, { color: colors.textMuted }]}>×</Text>
              </>
            )}
            <Text style={[styles.value, { color: colors.textPrimary }]}>{row.reps}</Text>
            {!targets.weighted && <Text style={[styles.unit, { color: colors.textMuted }]}>reps</Text>}
          </View>
          {row.verdict && (
            <Text style={[styles.verdict, { color: toneOf(row.verdict) }]}>{row.verdict.label}</Text>
          )}
        </View>
      ))}

      <View style={styles.footer}>
        <Text style={[styles.caption, styles.footerLeft, { color: colors.textSecondary }]}>{footerLeft}</Text>
        {summary.volume != null && (
          <Text style={[styles.total, { color: colors.textPrimary }]}>
            {formatWeight(summary.volume)} {weightUnit}
          </Text>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLabel: { marginBottom: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, borderBottomWidth: 1 },
  setLabel: { ...TYPE.second, minWidth: 46 },
  values: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  value: { ...TYPE.name, fontWeight: '700' },
  unit: TYPE.second,
  verdict: { fontSize: 14, fontWeight: '600' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 12 },
  footerLeft: { flex: 1, minWidth: 0 },
  caption: TYPE.second,
  total: { ...TYPE.name, fontWeight: '700' },
})
