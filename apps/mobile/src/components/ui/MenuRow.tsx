import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import type { LucideIcon } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

interface MenuRowProps {
  label: string
  description?: string
  icon?: LucideIcon
  destructive?: boolean
  loading?: boolean
  onPress: () => void
}

/** One thing to do, in a menu from the bottom. */
export function MenuRow({ label, description, icon: Icon, destructive, loading, onPress }: MenuRowProps) {
  const { colors } = useTheme()
  const accent = destructive ? colors.error : colors.primary
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!loading, busy: !!loading }}
      style={[styles.row, loading && styles.busy]}
    >
      {loading ? <ActivityIndicator size="small" color={accent} style={styles.icon} /> : Icon && <Icon size={22} color={accent} />}
      <View style={styles.text}>
        <Text style={[styles.label, { color: destructive ? colors.error : colors.textPrimary }]}>{label}</Text>
        {!!description && <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>}
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 62, paddingVertical: 8 },
  busy: { opacity: 0.5 },
  icon: { width: 22 },
  text: { flex: 1, gap: 2 },
  label: TYPE.name,
  description: TYPE.second,
})
