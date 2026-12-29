import { StyleSheet, Text, View } from 'react-native'
import { AlertCircle } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

/** What went wrong with a form as a whole, over its fields. One field's own error stands under it (`Input`). */
export function FormError({ message }: { message: string | null }) {
  const { colors } = useTheme()
  if (!message) return null
  return (
    <View accessibilityRole="alert" style={styles.line}>
      <AlertCircle color={colors.error} size={20} />
      <Text style={[styles.text, { color: colors.error }]}>{message}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  text: { ...TYPE.second, flex: 1 },
})
