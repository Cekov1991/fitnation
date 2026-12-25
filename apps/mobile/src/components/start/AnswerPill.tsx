import { useRef, useState, type ReactNode } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { RADIUS } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'
import { MOTION } from './motion'
import { START } from './tokens'

/** Where on the screen something was tapped: the reply starts its way from there. */
export interface Spot {
  right: number
  top: number
}

export function spotOf(view: View | null, use: (spot: Spot | null) => void): void {
  if (!view) return use(null)
  view.measureInWindow((x, y, width) => use({ right: x + width, top: y }))
}

interface AnswerPillProps {
  label: string
  /** Read out instead of the label: "3 days" for a 3. */
  spoken?: string
  /** A circle, one of a row that shares the width. */
  round?: boolean
  icon?: ReactNode
  loading?: boolean
  disabled?: boolean
  onPress: (from: Spot | null) => void
}

/** Something the person can say: tapping it is the answer and the way on. */
export function AnswerPill({ label, spoken, round, icon, loading, disabled, onPress }: AnswerPillProps) {
  const { colors } = useTheme()
  const ref = useRef<View>(null)
  // It comes in under the finger that just answered the question before.
  const [since] = useState(() => Date.now())
  return (
    <TouchableOpacity
      ref={ref}
      onPress={() => {
        if (Date.now() - since >= MOTION.deaf) spotOf(ref.current, onPress)
      }}
      disabled={disabled || loading}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={[styles.pill, round && styles.round, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
    >
      {/* The label keeps its place under the spinner, so the pill does not change size. */}
      <View style={[styles.inner, loading && styles.hidden]}>
        {icon}
        <Text style={[styles.label, round && styles.roundLabel, { color: colors.textPrimary }]}>{label}</Text>
      </View>
      {loading && <ActivityIndicator color={colors.textPrimary} style={StyleSheet.absoluteFill} />}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  pill: {
    minHeight: START.answer.minHeight,
    justifyContent: 'center',
    paddingVertical: START.answer.paddingVertical,
    paddingHorizontal: START.answer.paddingHorizontal,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  inner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hidden: { opacity: 0 },
  label: { fontSize: START.answer.fontSize, fontWeight: '600' },
  round: { minHeight: 0, paddingVertical: 0, paddingHorizontal: 0, aspectRatio: 1, alignItems: 'center' },
  roundLabel: { fontSize: START.day.fontSize, fontWeight: '700' },
})
