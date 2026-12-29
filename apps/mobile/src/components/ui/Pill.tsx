import { forwardRef, type ReactNode } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View, type TouchableOpacityProps } from 'react-native'
import { readableOn } from '@fit-nation/shared'
import { RADIUS } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'

/**
 * Something to choose: an answer in the start chat, a day, a filter, an
 * option. The chosen one is solid in the brand's colour.
 */
export const PILL = {
  minHeight: 48,
  paddingVertical: 11,
  paddingHorizontal: 20,
  fontSize: 16,
  /** A circle, one of a row that shares the width: a number of days. */
  round: { maxWidth: 48, fontSize: 18 },
  /** In a line of small things; its touch area is still 44. */
  small: { minHeight: 38, paddingVertical: 8, paddingHorizontal: 14, fontSize: 14 },
  /** Between pills, in every direction. */
  gap: 8,
} as const

interface PillProps extends Omit<TouchableOpacityProps, 'children'> {
  label: string
  /** Read out instead of the label: "3 days" for a 3. */
  spoken?: string
  /** One of a set to choose from: chosen or not. Leave it out for a pill that only does something. */
  selected?: boolean
  round?: boolean
  small?: boolean
  /** Only an outline: a day that is behind you. */
  outline?: boolean
  /** Words in the brand's colour: the one that comes next. */
  accent?: boolean
  /** In a menu, whose surface is a pill's own colour. */
  onSurface?: boolean
  icon?: ReactNode
  iconRight?: ReactNode
  loading?: boolean
}

/** The colour of the words and icons on a pill. */
export function usePillContentColor(selected = false): string {
  const { colors } = useTheme()
  return selected ? readableOn(colors.primary, colors.textButton, colors.textButtonDark) : colors.textPrimary
}

export const Pill = forwardRef<View, PillProps>(function Pill(
  { label, spoken, selected, round, small, outline, accent, onSurface, icon, iconRight, loading, disabled, style, ...props },
  ref,
) {
  const { colors } = useTheme()
  const content = usePillContentColor(selected)
  const color = accent && !selected ? colors.primary : content
  return (
    <TouchableOpacity
      ref={ref}
      disabled={disabled || loading}
      activeOpacity={0.7}
      hitSlop={small ? 6 : undefined}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled: !!disabled, busy: !!loading, selected }}
      style={[
        styles.pill,
        small && styles.small,
        round && styles.round,
        selected
          ? { backgroundColor: colors.primary, borderColor: colors.primary }
          : { backgroundColor: outline ? undefined : onSurface ? colors.bgElevated : colors.bgSurface, borderColor: colors.border },
        style,
      ]}
      {...props}
    >
      {/* The label keeps its place under the spinner, so the pill does not change size. */}
      <View style={[styles.inner, small && styles.smallInner, loading && styles.hidden]}>
        {icon}
        <Text numberOfLines={1} style={[styles.label, small && styles.smallLabel, round && styles.roundLabel, { color }]}>
          {label}
        </Text>
        {iconRight}
      </View>
      {loading && <ActivityIndicator color={color} style={StyleSheet.absoluteFill} />}
    </TouchableOpacity>
  )
})

const styles = StyleSheet.create({
  pill: {
    minHeight: PILL.minHeight,
    justifyContent: 'center',
    paddingVertical: PILL.paddingVertical,
    paddingHorizontal: PILL.paddingHorizontal,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  small: {
    minHeight: PILL.small.minHeight,
    paddingVertical: PILL.small.paddingVertical,
    paddingHorizontal: PILL.small.paddingHorizontal,
  },
  round: { minHeight: 0, paddingVertical: 0, paddingHorizontal: 0, aspectRatio: 1, alignItems: 'center' },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  smallInner: { gap: 7 },
  hidden: { opacity: 0 },
  label: { fontSize: PILL.fontSize, fontWeight: '600', flexShrink: 1 },
  smallLabel: { fontSize: PILL.small.fontSize },
  roundLabel: { fontSize: PILL.round.fontSize, fontWeight: '700' },
})
