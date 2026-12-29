import { useState, useRef, type ReactNode } from 'react'
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

interface InputProps extends TextInputProps {
  label?: string
  error?: string
  leftIcon?: ReactNode
  rightElement?: ReactNode
  readOnly?: boolean
  /** In a menu, whose surface is a field's own colour. */
  onSurface?: boolean
  /** No room under it: it stands in a line, or right over a list. */
  flush?: boolean
  inputRef?: React.RefObject<TextInput | null>
  onFocusScroll?: () => void
}

export function Input({ label, error, leftIcon, rightElement, readOnly, onSurface, flush, inputRef, onFocusScroll, ...props }: InputProps) {
  const { colors } = useTheme()
  const [isFocused, setIsFocused] = useState(false)
  const internalRef = useRef<TextInput>(null)
  const ref = inputRef ?? internalRef

  const borderColor = error
    ? colors.error
    : isFocused
    ? colors.primary
    : colors.border

  return (
    <View style={!flush && styles.wrap}>
      {label && <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>}
      <View
        style={[
          styles.field,
          { backgroundColor: onSurface ? colors.bgElevated : colors.bgSurface, borderColor },
        ]}
      >
        {leftIcon}
        <TextInput
          ref={ref}
          {...props}
          style={[styles.input, { color: readOnly ? colors.textMuted : colors.textPrimary }, props.style]}
          placeholderTextColor={colors.textMuted}
          underlineColorAndroid="transparent"
          editable={!readOnly && props.editable !== false}
          onFocus={(e) => {
            if (!readOnly) {
              setIsFocused(true)
              onFocusScroll?.()
            }
            props.onFocus?.(e)
          }}
          onBlur={(e) => {
            setIsFocused(false)
            props.onBlur?.(e)
          }}
        />
        {rightElement}
      </View>
      {error && <Text style={[styles.error, { color: colors.error }]}>{error}</Text>}
    </View>
  )
}

/** One line is a pill; a field for several lines keeps the same corners. */
export const FIELD = { minHeight: 52, radius: 26, paddingHorizontal: 18 } as const

const styles = StyleSheet.create({
  wrap: { marginBottom: 18 },
  label: { ...TYPE.label, marginBottom: 8 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: FIELD.minHeight,
    paddingHorizontal: FIELD.paddingHorizontal,
    borderWidth: 1,
    borderRadius: FIELD.radius,
  },
  input: { flex: 1, paddingHorizontal: 0, paddingVertical: 13, fontSize: 16 },
  error: { fontSize: 13, lineHeight: 18, marginTop: 6 },
})
