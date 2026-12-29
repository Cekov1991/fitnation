import { StyleSheet, TouchableOpacity, type TouchableOpacityProps } from 'react-native'
import type { LucideIcon } from 'lucide-react-native'
import { RADIUS } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'

export const ROUND_BUTTON = { size: 46, icon: 20, back: 24 } as const

interface RoundButtonProps extends Omit<TouchableOpacityProps, 'children'> {
  icon: LucideIcon
  /** What it does, for a screen reader: there is no word on it. */
  label: string
  iconSize?: number
  /** On a surface (the rest timer, a menu) it is the darker one of the two. */
  onSurface?: boolean
}

/** A button that only has an icon: back, edit, add, plus and minus. */
export function RoundButton({ icon: Icon, label, iconSize = ROUND_BUTTON.icon, onSurface, disabled, style, ...props }: RoundButtonProps) {
  const { colors } = useTheme()
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={[
        styles.round,
        { backgroundColor: onSurface ? colors.bgElevated : colors.bgSurface, borderColor: colors.border, opacity: disabled ? 0.4 : 1 },
        style,
      ]}
      {...props}
    >
      <Icon size={iconSize} color={colors.textPrimary} />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  round: {
    width: ROUND_BUTTON.size,
    height: ROUND_BUTTON.size,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
