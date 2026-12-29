import { StyleSheet, Text, TouchableOpacity } from 'react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { usePillContentColor } from './Pill'

interface ChoiceProps {
  label: string
  /** What it means, under it. */
  detail?: string
  selected: boolean
  /** More than one can be chosen. */
  multi?: boolean
  /** In a menu, whose surface is its own colour. */
  onSurface?: boolean
  onPress: () => void
}

/** A pill with a second line, as wide as the page: a goal, a level, a focus. */
export function Choice({ label, detail, selected, multi, onSurface, onPress }: ChoiceProps) {
  const { colors } = useTheme()
  const color = usePillContentColor(selected)
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: selected }}
      style={[
        styles.choice,
        selected
          ? { backgroundColor: colors.primary, borderColor: colors.primary }
          : { backgroundColor: onSurface ? colors.bgElevated : colors.bgSurface, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.label, { color }]}>{label}</Text>
      {!!detail && <Text style={[styles.detail, { color: selected ? color : colors.textSecondary }]}>{detail}</Text>}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  choice: { minHeight: 64, justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 32, borderWidth: 1 },
  label: TYPE.name,
  detail: TYPE.second,
})
