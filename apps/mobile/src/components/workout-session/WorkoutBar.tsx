import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'
import { Check, X } from 'lucide-react-native'
import { SCREEN } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { SessionClock } from './SessionClock'
import { WORKOUT_TOP } from './topSizes'

interface WorkoutBarProps {
  elapsedSV: SharedValue<number>
  /** The exercise that is open, counted from 0, and how many there are. */
  index: number
  count: number
  onCancel: () => void
  isCancelling?: boolean
  /** Left out while the workout is still being started. */
  onFinish?: () => void
  isFinishing?: boolean
}

/** The top line of a workout: Cancel, the clock and Finish. */
export function WorkoutBar({ elapsedSV, index, count, onCancel, isCancelling = false, onFinish, isFinishing = false }: WorkoutBarProps) {
  const { colors } = useTheme()
  return (
    <View style={styles.bar}>
      <TouchableOpacity onPress={onCancel} disabled={isCancelling} activeOpacity={0.7} accessibilityRole="button" style={styles.side}>
        <X size={18} color={colors.textPrimary} />
        <Text maxFontSizeMultiplier={1.2} style={[styles.sideLabel, { color: colors.textPrimary }]}>
          {isCancelling ? 'Cancelling...' : 'Cancel'}
        </Text>
      </TouchableOpacity>

      <View style={styles.clock}>
        <SessionClock elapsedSV={elapsedSV} color={colors.textPrimary} fontSize={17} fontWeight="700" />
        {count > 0 && (
          <Text maxFontSizeMultiplier={1.2} style={[styles.count, { color: colors.textSecondary }]}>
            {index + 1} / {count}
          </Text>
        )}
      </View>

      <TouchableOpacity
        onPress={onFinish}
        disabled={!onFinish || isFinishing}
        activeOpacity={0.7}
        accessibilityRole="button"
        style={[styles.side, styles.right]}
      >
        <Check size={18} color={colors.textPrimary} />
        <Text maxFontSizeMultiplier={1.2} style={[styles.sideLabel, { color: colors.textPrimary }]}>
          {isFinishing ? 'Finishing...' : 'Finish'}
        </Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  // Over the name, which folds away under it while someone types.
  bar: { height: WORKOUT_TOP.bar, flexDirection: 'row', alignItems: 'center', paddingHorizontal: SCREEN.paddingX, zIndex: 1 },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  right: { justifyContent: 'flex-end' },
  sideLabel: { fontSize: 15, fontWeight: '600' },
  clock: { alignItems: 'center' },
  count: { ...TYPE.second, fontSize: 12, lineHeight: 15 },
})
