import { StyleSheet, Text, TouchableOpacity } from 'react-native'
import { ChevronDown } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { FIELD } from './Input'

interface SelectFieldProps {
  /** What is chosen here, for a screen reader. */
  label: string
  value: string | undefined
  placeholder: string
  disabled?: boolean
  onPress: () => void
}

/** A field that is chosen instead of typed: it looks like an `Input` and opens an `OptionSheet`. */
export function SelectField({ label, value, placeholder, disabled, onPress }: SelectFieldProps) {
  const { colors } = useTheme()
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value ?? placeholder}`}
      style={[styles.field, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
    >
      <Text numberOfLines={1} style={[styles.value, { color: value ? colors.textPrimary : colors.textMuted }]}>
        {value ?? placeholder}
      </Text>
      <ChevronDown size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: FIELD.minHeight,
    paddingHorizontal: FIELD.paddingHorizontal,
    borderWidth: 1,
    borderRadius: FIELD.radius,
  },
  value: { ...TYPE.body, flex: 1 },
})
