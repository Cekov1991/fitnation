import { StyleSheet, TouchableOpacity } from 'react-native'
import { MoreVertical } from 'lucide-react-native'
import { useTheme } from '../../context/ThemeContext'

/** The three dots at the end of a row or a title: more that can be done with it. */
export function DotsButton({ label, onPress }: { /** For a screen reader: whose menu it is. */ label: string; onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={label} style={styles.dots}>
      <MoreVertical size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  // A finger's room, part of it past the page's edge, so the dots stand in line with it.
  dots: { width: 44, height: 44, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
})
