import { useState, type RefObject } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { withAlpha } from '@fit-nation/shared'
import { RADIUS } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { CODE_LENGTH, codeFrom } from '../../lib/passwordCode'

export const CODE_INPUT = { height: 60, gap: 8 } as const

interface CodeInputProps {
  /** What a screen reader calls it. */
  label: string
  value: string
  /** Gets digits only, however they came. */
  onChange: (code: string) => void
  /** Being checked: dim, and it takes nothing. The keyboard stays. */
  busy?: boolean
  error?: string
  inputRef?: RefObject<TextInput | null>
}

/**
 * Six boxes for a code. One field lies over them, unseen, and gets what is
 * typed: so a tap anywhere, pasting and the phone's own offer of the code work
 * as in any field.
 */
export function CodeInput({ label, value, onChange, busy = false, error, inputRef }: CodeInputProps) {
  const { colors } = useTheme()
  const [isFocused, setIsFocused] = useState(false)

  return (
    <View style={styles.wrap}>
      {/* Not collapsable: a view that only exists while it's dim takes the field out of the page, and the keyboard with it. */}
      <View collapsable={false} style={busy && styles.busy}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.boxes}>
          {Array.from({ length: CODE_LENGTH }, (_, i) => (
            <View
              key={i}
              style={[
                styles.box,
                { backgroundColor: colors.bgSurface, borderColor: isFocused && i === value.length ? colors.primary : colors.border },
              ]}
            >
              <Text maxFontSizeMultiplier={1.2} style={[styles.digit, { color: colors.textPrimary }]}>
                {value[i]}
              </Text>
            </View>
          ))}
        </View>
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={(text) => {
            if (!busy) onChange(codeFrom(text))
          }}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          accessibilityLabel={label}
          accessibilityState={{ busy }}
          // Not `caretHidden`: without a cursor Android offers no Paste.
          selectionColor="transparent"
          underlineColorAndroid="transparent"
          // Unseen on the boxes. Not "transparent": Android takes that for no color at all, and writes in black.
          style={[StyleSheet.absoluteFill, styles.field, { color: withAlpha(colors.bgSurface, 0.01) }]}
        />
      </View>
      {error && (
        <Text accessibilityRole="alert" style={[styles.error, { color: colors.error }]}>
          {error}
        </Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { marginTop: 4, marginBottom: 18 },
  busy: { opacity: 0.6 },
  boxes: { flexDirection: 'row', gap: CODE_INPUT.gap },
  box: {
    flex: 1,
    height: CODE_INPUT.height,
    borderRadius: RADIUS.row,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: TYPE.figureSmall,
  field: { padding: 0 },
  error: { ...TYPE.second, marginTop: 10 },
})
