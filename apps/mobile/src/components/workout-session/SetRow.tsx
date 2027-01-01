import { memo } from 'react'
import type { ReactNode } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { formatWeight } from '@fit-nation/shared'
import type { WeightUnit } from '@fit-nation/shared'
import { Check, MoreVertical } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

/**
 * A set that is done, or one still waiting: a line on the page with a hairline
 * under it. A logged set carries its numbers and a check, a waiting one only an
 * empty ring: its numbers come when it opens.
 *
 * Both are drawn again only when something in them changes: logging a set
 * changes one row, and the open card waits with its glide for all of them.
 */
interface SetLineProps {
  setNumber: number
  done: boolean
  onOpenMenu: (setNumber: number) => void
  /** What was lifted. */
  children?: ReactNode
}

function SetLine({ setNumber, done, onOpenMenu, children }: SetLineProps) {
  const { colors } = useTheme()
  const quiet = done ? colors.textSecondary : colors.textMuted
  return (
    <View style={[styles.row, { borderBottomColor: colors.borderSubtle }]}>
      {done ? <Check size={18} color={colors.done} /> : <View style={[styles.ring, { borderColor: colors.border }]} />}
      <Text style={[styles.set, { color: quiet }]}>Set {setNumber}</Text>
      {children ?? <View style={styles.touch} />}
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
  /** Null where the exercise takes no weight. */
  weight: number | null
  reps: number
  allowWeightLogging: boolean
  /** Required so a missed call site is a compile error. */
  weightUnit: WeightUnit
  /** A tap on the numbers. Has to stay the same function from draw to draw (see above). */
  onEdit: (setNumber: number) => void
  onOpenMenu: (setNumber: number) => void
}

export const CompletedSetRow = memo(function CompletedSetRow({
  setNumber,
  weight,
  reps,
  allowWeightLogging,
  weightUnit,
  onEdit,
  onOpenMenu,
}: CompletedSetRowProps) {
  const { colors } = useTheme()
  const lifted = allowWeightLogging ? (weight != null ? formatWeight(weight) : '--') : null
  const unit = [styles.unit, { color: colors.textSecondary }]
  return (
    <SetLine done setNumber={setNumber} onOpenMenu={onOpenMenu}>
      <TouchableOpacity
        onPress={() => onEdit(setNumber)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`Edit Set ${setNumber}: ${lifted != null ? `${lifted} ${weightUnit}, ` : ''}${reps} reps`}
        style={styles.touch}
      >
        <Text style={[styles.values, { color: colors.textPrimary }]}>
          {lifted != null && (
            <>
              {lifted}
              <Text style={unit}>{` ${weightUnit} × `}</Text>
            </>
          )}
          {reps}
          <Text style={unit}> reps</Text>
        </Text>
      </TouchableOpacity>
    </SetLine>
  )
})

interface PendingSetRowProps {
  setNumber: number
  onOpenMenu: (setNumber: number) => void
}

export const PendingSetRow = memo(function PendingSetRow(line: PendingSetRowProps) {
  return <SetLine {...line} done={false} />
})

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingLeft: 14, borderBottomWidth: 1 },
  ring: { width: 14, height: 14, margin: 2, borderRadius: 7, borderWidth: 2 },
  set: { ...TYPE.name, fontWeight: '500', minWidth: 46 },
  touch: { flex: 1, minHeight: 44, justifyContent: 'center' },
  values: { ...TYPE.name, fontWeight: '700', fontVariant: ['tabular-nums'] },
  unit: { fontSize: 14, fontWeight: '400' },
  dots: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
})
