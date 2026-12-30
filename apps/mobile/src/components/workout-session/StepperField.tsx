import { memo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native'
import { Minus, Plus } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { RoundButton } from '../ui/RoundButton'

/**
 * One number of a set (SetLogCard, SetEditCard): what it is, a − and a +, and
 * the number itself between them. The number is a tappable input, so one-tap
 * stepping and keyboard entry write the same draft string; when the draft is
 * empty the suggestion shows as a placeholder.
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
  /** Draft value as a string; empty means "use the placeholder suggestion". */
  value: string
  onChangeText: (v: string) => void
  /** One tap on − / +; the owner computes the next value and writes the draft. */
  onStep: (dir: 1 | -1) => void
  /** After the number: the weight unit. */
  unit?: string
  keyboardType: 'decimal-pad' | 'number-pad'
  placeholder?: string
  /** For an owner that sends people here: focusing it opens the keyboard. */
  inputRef?: RefObject<TextInput | null>
}

export const StepperField = memo(function StepperField({
  label,
  hint,
  tag,
  value,
  onChangeText,
  onStep,
  unit,
  keyboardType,
  placeholder,
  inputRef,
}: StepperFieldProps) {
  const { colors } = useTheme()
  const { width, fontScale } = useWindowDimensions()
  const [focused, setFocused] = useState(false)
  const ownRef = useRef<TextInput>(null)
  const input = inputRef ?? ownRef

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
        onPress={() => input.current?.focus()}
        style={[styles.value, { width: width < STEPPER_FIELD.narrow ? STEPPER_FIELD.valueWidthNarrow : STEPPER_FIELD.valueWidth }]}
      >
        <TextInput
          // Android leaves the box empty when its placeholder changes just after it appeared. It never changes while someone types.
          key={placeholder}
          ref={input}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType={keyboardType}
          placeholder={placeholder}
          placeholderTextColor={colors.textPrimary}
          underlineColorAndroid="transparent"
          accessibilityLabel={label}
          maxFontSizeMultiplier={1.2}
          style={[styles.input, { color: focused ? colors.primary : colors.textPrimary }]}
        />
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
