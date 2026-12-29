import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { ChevronRight, type LucideIcon } from 'lucide-react-native'
import { readableOn } from '@fit-nation/shared'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

interface DoorButtonProps {
  icon: LucideIcon
  title: string
  detail: string
  onPress: () => void
}

/** The way into something as big as the page it is on: Nutrition. A line in a list would hide it. */
export function DoorButton({ icon: Icon, title, detail, onPress }: DoorButtonProps) {
  const { colors } = useTheme()
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      style={[styles.door, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
    >
      <View style={[styles.disc, { backgroundColor: colors.primary }]}>
        <Icon size={24} color={readableOn(colors.primary, colors.textButton, colors.textButtonDark)} />
      </View>
      <View style={styles.words}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.detail, { color: colors.textSecondary }]}>{detail}</Text>
      </View>
      <ChevronRight size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  door: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, paddingVertical: 12, paddingLeft: 12, paddingRight: 18, borderRadius: 38, borderWidth: 1 },
  disc: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, minWidth: 0 },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  detail: TYPE.second,
})
