import { memo, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { Keyboard, StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native'
import { Minus, Plus } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { RoundButton } from '../ui/RoundButton'
import { boxText } from './draftWeight'

/**
 * One number of a set (SetLogCard, SetEditCard): what it is, a − and a +, and
 * the number itself between them. The number is a tappable input, so one-tap
 * stepping and keyboard entry write the same draft string; while the draft is
 * empty the suggestion stands in the box. A tap selects the whole number, so
 * the next digit replaces it.
 */
export const STEPPER_FIELD = { minHeight: 52, value: 30, valueWidth: 116, valueWidthNarrow: 100, narrow: 380 } as const

/** Fallback when the API sends no equipment step for the exercise. */
export const DEFAULT_WEIGHT_STEP = 2.5

interface StepperFieldProps {
  /** "Weight", "Reps". */
  label: string
  /** Under it, small: "±2.5", "Target 8–12". */
  hint?: string
  /** After the hint, in colour: where a suggested weight comes from. */
  tag?: string
  /** Draft value as a string; empty means "use the suggestion". */
  value: string
  /** What stands in the box until something else is typed. */
  suggestion?: string
  onChangeText: (v: string) => void
  /** One tap on − / +; the owner computes the next value and writes the draft. */
  onStep: (dir: 1 | -1) => void
  /** After the number: the weight unit. */
  unit?: string
  keyboardType: 'decimal-pad' | 'number-pad'
  /** For a box with nothing to suggest. */
  placeholder?: string
  /** For an owner that sends people here: focusing it opens the keyboard. */
  inputRef?: RefObject<TextInput | null>
}

export const StepperField = memo(function StepperField({
  label,
  hint,
  tag,
  value,
  suggestion,
  onChangeText,
  onStep,
  unit,
  keyboardType,
  placeholder,
  inputRef,
}: StepperFieldProps) {
  const { colors } = useTheme()
  const { width, fontScale } = useWindowDimensions()
  const [isTyping, setIsTyping] = useState(false)
  const ownRef = useRef<TextInput>(null)
  const input = inputRef ?? ownRef
  const text = boxText(value, suggestion, isTyping)

  // Not `selectTextOnFocus`: Android then selects once more after the first digit, and the second one replaces it.
  const selectAll = () => input.current?.setSelection(0, text.length)

  // Android's back gesture hides the keyboard and leaves the box open, maybe empty.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidHide', () => input.current?.blur())
    return () => sub.remove()
  }, [input])

  return (
    // Room for a hint of two lines, also where it has one: the box is as tall for every set.
    <View style={[styles.row, { minHeight: STEPPER_FIELD.minHeight * Math.max(1, fontScale) }]}>
      <View style={styles.what}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
        {!!hint && (
          <Text numberOfLines={2} style={[styles.hint, { color: colors.textSecondary }]}>
            {hint}
            {!!tag && (
              <>
                {' · '}
                <Text style={[styles.tag, { color: colors.done }]}>{tag}</Text>
              </>
            )}
          </Text>
        )}
      </View>
      <RoundButton onSurface icon={Minus} label={`Less ${label.toLowerCase()}`} onPress={() => onStep(-1)} />
      <TouchableOpacity
        activeOpacity={0.9}
        // The input inside is what a screen reader stops at.
        accessible={false}
        onPress={() => (input.current?.isFocused() ? selectAll() : input.current?.focus())}
        style={[styles.value, { width: width < STEPPER_FIELD.narrow ? STEPPER_FIELD.valueWidthNarrow : STEPPER_FIELD.valueWidth }]}
      >
        {/* Every tap is the touchable's: one on the box itself would put the cursor somewhere in the number. */}
        <View pointerEvents="none">
          <TextInput
            ref={input}
            value={text}
            onChangeText={(typed) => {
              setIsTyping(true)
              onChangeText(typed)
            }}
            onFocus={selectAll}
            onBlur={() => setIsTyping(false)}
            keyboardType={keyboardType}
            placeholder={suggestion ?? placeholder}
            placeholderTextColor={colors.textMuted}
            underlineColorAndroid="transparent"
            accessibilityLabel={label}
            maxFontSizeMultiplier={1.2}
            // Not on focus already: an iPhone forgets what is selected when the colour changes.
            style={[styles.input, { color: isTyping ? colors.primary : colors.textPrimary }]}
          />
        </View>
        {!!unit && <Text style={[styles.unit, { color: colors.textSecondary }]}>{unit}</Text>}
      </TouchableOpacity>
      <RoundButton onSurface icon={Plus} label={`More ${label.toLowerCase()}`} onPress={() => onStep(1)} />
    </View>
  )
})

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  what: { flex: 1, minWidth: 0 },
  label: { ...TYPE.name, lineHeight: 20 },
  hint: { fontSize: 13, lineHeight: 16 },
  tag: { fontWeight: '600' },
  value: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  input: {
    minWidth: 32,
    padding: 0,
    fontSize: STEPPER_FIELD.value,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  unit: { ...TYPE.second, marginTop: 8 },
})
