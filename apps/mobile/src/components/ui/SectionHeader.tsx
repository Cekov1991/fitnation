import type { ReactNode } from 'react'
import { StyleSheet, Text, TouchableOpacity, View, type StyleProp, type ViewStyle } from 'react-native'
import { SECTION_GAP } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

interface SectionHeaderProps {
  title: string
  /** A sentence under it. */
  subtitle?: string
  action?: { label: string; onPress: () => void }
  /** Something else across from the title: a round button. */
  right?: ReactNode
  /** Margins only. */
  style?: StyleProp<ViewStyle>
}

/** The heading over a part of a page ("Recent Sessions"), with room above it instead of a line or a box. */
export function SectionHeader({ title, subtitle, action, right, style }: SectionHeaderProps) {
  const { colors } = useTheme()
  return (
    <View style={[styles.header, style]}>
      <View style={styles.row}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        {action && (
          <TouchableOpacity onPress={action.onPress} accessibilityRole="button" hitSlop={12}>
            <Text style={[styles.action, { color: colors.primary }]}>{action.label}</Text>
          </TouchableOpacity>
        )}
        {right}
      </View>
      {!!subtitle && <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  header: { marginTop: SECTION_GAP + 4, marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { ...TYPE.mid, flexShrink: 1 },
  subtitle: { ...TYPE.body, marginTop: 4 },
  action: { fontSize: 14, fontWeight: '600' },
})
