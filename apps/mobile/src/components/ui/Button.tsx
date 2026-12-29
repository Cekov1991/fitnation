import type { ReactNode } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import type { TouchableOpacityProps } from 'react-native'
import { readableOn, withAlpha } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { RADIUS } from '../../constants/layout'

/**
 * The one button.
 *
 * Every tappable pill of text in the app is this component. Screens do not
 * draw a TouchableOpacity with padding and a coloured background — that is
 * how the app ended up with rounded-xl and rounded-2xl CTAs side by side and
 * three different "Start Workout"s. The sizes are pinned in BUTTON and the
 * looks in `variant`; `ui-standards.test.ts` fails on a hand-rolled copy.
 *
 * Variants
 * - primary        solid primary colour, the screen's main action ("Start Workout", "Save")
 * - accent         solid secondary colour, an in-progress main action ("Continue Workout")
 * - secondary      an outline ("Next Exercise", "Repeat This Session", a menu's "Cancel")
 * - ghost          text only ("Skip", "Cancel" under a primary)
 * - destructive    the same outline with red words ("Cancel Workout", "Delete")
 * - destructiveSolid  solid error fill, textButton text — the final confirmation of an irreversible action ("Delete Account" in the delete sheet)
 * - plain          words with a coloured icon, as wide as they are ("Add Exercise", "Overview")
 * - onBrand        solid textButton fill with brand text — the main action on a brand-gradient card ("Log Set")
 * - onBrandGhost   translucent textButton fill — the secondary action on a brand-gradient card ("Cancel", "Generate Smart Workout")
 *
 * Sizes: md is the full-width CTA; sm is for a pair of buttons inside a card
 * or a dialog row.
 */
export const BUTTON = {
  md: { minHeight: 54, paddingVertical: 14, fontSize: 16, radius: RADIUS.row, icon: 20 },
  sm: { minHeight: 44, paddingVertical: 10, fontSize: 14, radius: RADIUS.control, icon: 16 },
} as const

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'destructive' | 'destructiveSolid' | 'plain' | 'onBrand' | 'onBrandGhost'
export type ButtonSize = 'md' | 'sm'

export interface ButtonProps extends Omit<TouchableOpacityProps, 'children'> {
  label: string
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  /** Leading icon, already sized — pass `BUTTON[size].icon` and the colour from `useButtonContentColor`. */
  icon?: ReactNode
  /** Trailing icon (a chevron on a row-like button). Same sizing rule as `icon`. */
  iconRight?: ReactNode
}

/** The buttons with a fill of their own; the others are quieter, in words too. */
const SOLID: ReadonlySet<ButtonVariant> = new Set(['primary', 'accent', 'destructiveSolid', 'onBrand', 'onBrandGhost'])

/** The colour of text and icons on each variant, for callers rendering an `icon`. On a `plain` one the icon is the brand's colour instead. */
export function useButtonContentColor(variant: ButtonVariant = 'primary'): string {
  const { colors } = useTheme()
  switch (variant) {
    case 'primary':
      return readableOn(colors.primary, colors.textButton, colors.textButtonDark)
    case 'accent':
      return readableOn(colors.secondary, colors.textButton, colors.textButtonDark)
    case 'destructiveSolid':
    case 'onBrandGhost':
      return colors.textButton
    case 'onBrand':
      return colors.primary
    case 'destructive':
      return colors.error
    case 'ghost':
      return colors.textSecondary
    default:
      return colors.textPrimary
  }
}

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  loading,
  icon,
  iconRight,
  style,
  disabled,
  ...props
}: ButtonProps) {
  const { colors } = useTheme()
  const contentColor = useButtonContentColor(variant)
  const dims = BUTTON[size]

  const surface: Record<ButtonVariant, object> = {
    primary: { backgroundColor: colors.primary },
    accent: { backgroundColor: colors.secondary },
    secondary: { borderWidth: 1, borderColor: colors.border },
    ghost: {},
    destructive: { borderWidth: 1, borderColor: colors.border },
    destructiveSolid: { backgroundColor: colors.error },
    plain: styles.plain,
    onBrand: { backgroundColor: colors.textButton },
    onBrandGhost: {
      backgroundColor: withAlpha(colors.textButton, 0.15),
      borderWidth: 1,
      borderColor: withAlpha(colors.textButton, 0.25),
    },
  }

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      activeOpacity={0.8}
      disabled={disabled || loading}
      style={[styles.base, { borderRadius: dims.radius, opacity: disabled ? 0.6 : 1 }, surface[variant], style]}
      {...props}
    >
      <View
        style={[
          styles.inner,
          { minHeight: dims.minHeight, paddingVertical: dims.paddingVertical },
          variant === 'plain' && styles.plainInner,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={contentColor} />
        ) : (
          <>
            {icon}
            <Text style={{ color: contentColor, fontSize: dims.fontSize, fontWeight: SOLID.has(variant) ? '700' : '600', flexShrink: 1, textAlign: 'center' }}>
              {label}
            </Text>
            {iconRight}
          </>
        )}
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  base: { alignSelf: 'stretch', overflow: 'hidden' },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
  plain: { alignSelf: 'flex-start' },
  plainInner: { minHeight: BUTTON.sm.minHeight, paddingVertical: 0, paddingHorizontal: 0 },
})
