import { StyleSheet, Text } from 'react-native'
import type { StyleProp, TextStyle } from 'react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

/**
 * The quiet word above a group ("Your Details", "Active Plan") and under a
 * figure. In normal letters: a small shout over every group is what the boxes
 * needed. A heading over a part of the page is a <SectionHeader>.
 */
export const SECTION_LABEL = { ...TYPE.label, marginBottom: 8 } as const

interface SectionLabelProps {
  children: string
  /** `muted` for a caption that comes after its figure or value. */
  tone?: 'default' | 'muted'
  /** A status or brand colour for a caption that carries meaning ("Current", "Done"). Overrides `tone`. */
  color?: string
  numberOfLines?: number
  /** Margins only — never a size. */
  style?: StyleProp<TextStyle>
}

export function SectionLabel({ children, tone = 'default', color, numberOfLines, style }: SectionLabelProps) {
  const { colors } = useTheme()
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[styles.label, { color: color ?? (tone === 'muted' ? colors.textMuted : colors.textSecondary) }, style]}
    >
      {children}
    </Text>
  )
}

const styles = StyleSheet.create({ label: SECTION_LABEL })
