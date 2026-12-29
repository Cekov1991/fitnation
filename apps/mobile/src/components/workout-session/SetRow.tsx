import { memo } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { formatWeight } from '@fit-nation/shared'
import type { WeightUnit } from '@fit-nation/shared'
import { Check, MoreVertical } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

/**
 * A set that is done, or one still waiting: a line on the page with a hairline
 * under it. A logged set carries real values and a check, a waiting one
 * placeholders and an empty ring.
 *
 * Both are drawn again only when something in them changes: logging a set
 * changes one row, and the open card waits with its glide for all of them.
 */
interface SetLineProps {
  setNumber: number
  done: boolean
  /** Null where the exercise takes no weight. */
  weight: string | null
  reps: string
  /** Required so a missed call site is a compile error. */
  weightUnit: WeightUnit
  onOpenMenu: (setNumber: number) => void
}

function SetLine({ setNumber, done, weight, reps, weightUnit, onOpenMenu }: SetLineProps) {
  const { colors } = useTheme()
  const quiet = done ? colors.textSecondary : colors.textMuted
  return (
    <View style={[styles.row, { borderBottomColor: colors.borderSubtle }]}>
      {done ? <Check size={18} color={colors.done} /> : <View style={[styles.ring, { borderColor: colors.border }]} />}
      <Text style={[styles.set, { color: quiet }]}>Set {setNumber}</Text>
      <Text style={[styles.values, { color: done ? colors.textPrimary : colors.textMuted }]}>
        {weight != null && (
          <>
            {weight}
            <Text style={[styles.unit, { color: quiet }]}>{` ${weightUnit} × `}</Text>
          </>
        )}
        {reps}
        <Text style={[styles.unit, { color: quiet }]}> reps</Text>
      </Text>
      <TouchableOpacity
        onPress={() => onOpenMenu(setNumber)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`Set ${setNumber} Options`}
        style={styles.dots}
      >
        <MoreVertical size={20} color={quiet} />
      </TouchableOpacity>
    </View>
  )
}

interface CompletedSetRowProps {
  setNumber: number
  weight: number | null
  reps: number
  allowWeightLogging: boolean
  weightUnit: WeightUnit
  onOpenMenu: (setNumber: number) => void
}

export const CompletedSetRow = memo(function CompletedSetRow({ weight, reps, allowWeightLogging, ...line }: CompletedSetRowProps) {
  return <SetLine {...line} done weight={allowWeightLogging ? (weight != null ? formatWeight(weight) : '--') : null} reps={String(reps)} />
})

interface PendingSetRowProps {
  setNumber: number
  allowWeightLogging: boolean
  weightUnit: WeightUnit
  onOpenMenu: (setNumber: number) => void
}

export const PendingSetRow = memo(function PendingSetRow({ allowWeightLogging, ...line }: PendingSetRowProps) {
  return <SetLine {...line} done={false} weight={allowWeightLogging ? '--' : null} reps="--" />
})

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingLeft: 14, borderBottomWidth: 1 },
  ring: { width: 14, height: 14, margin: 2, borderRadius: 7, borderWidth: 2 },
  set: { ...TYPE.name, fontWeight: '500', minWidth: 46 },
  values: { ...TYPE.name, flex: 1, fontWeight: '700', fontVariant: ['tabular-nums'] },
  unit: { fontSize: 14, fontWeight: '400' },
  dots: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
})
