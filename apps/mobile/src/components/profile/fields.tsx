import { useRef, useState } from 'react'
import type { ComponentProps, Ref } from 'react'
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import type { StyleProp, TextStyle } from 'react-native'
import { BOUNDS, MAX_INCHES, formatHeight, joinFeet, splitFeet, withAlpha, UNIT_OPTIONS } from '@fit-nation/shared'
import type { UnitSystem } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { RADIUS } from '../../constants/layout'

/**
 * The controls the profile sections are built from. Screens do not use these
 * directly — they render a section (GoalSection, AboutSection, …), which
 * arranges them. Kept in one file so the chip, the number box and the field
 * label are the same size on every page that asks a profile question.
 */

export function FieldLabel({ children, style }: { children: string; style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme()
  return <Text style={[styles.fieldLabel, { color: colors.textSecondary }, style]}>{children}</Text>
}

/** A field label with the chosen value echoed on the right, for chip rows. */
export function FieldHeader({ label, value }: { label: string; value: string | null }) {
  const { colors } = useTheme()
  return (
    <View style={styles.fieldHeader}>
      <FieldLabel>{label}</FieldLabel>
      {value && <Text style={[styles.fieldValue, { color: colors.primary }]}>{value}</Text>}
    </View>
  )
}

export function FieldError({ message }: { message?: string }) {
  const { colors } = useTheme()
  if (!message) return null
  return <Text style={[styles.fieldError, { color: colors.error }]}>{message}</Text>
}

interface NumberFieldProps extends ComponentProps<typeof TextInput> {
  label: string
  suffix?: string
  error?: string
}

/** A short numeric input with a unit suffix; three of these share a row. */
export function NumberField({ label, suffix, error, ...input }: NumberFieldProps) {
  return (
    <View style={styles.numberField}>
      <FieldLabel style={{ marginBottom: 8 }}>{label}</FieldLabel>
      <NumberBox {...input} accessibilityLabel={label} suffix={suffix} hasError={!!error} />
      <FieldError message={error} />
    </View>
  )
}

interface NumberBoxProps extends ComponentProps<typeof TextInput> {
  suffix?: string
  hasError?: boolean
  inputRef?: Ref<TextInput>
}

/** The box itself: a bold number and its unit. */
function NumberBox({ suffix, hasError, inputRef, ...input }: NumberBoxProps) {
  const { colors } = useTheme()
  return (
    <View style={[styles.numberBox, { backgroundColor: colors.bgSurface }, hasError && { borderWidth: 1, borderColor: colors.error }]}>
      <TextInput {...input} ref={inputRef} placeholderTextColor={colors.textMuted} style={[styles.numberInput, { color: colors.textPrimary }]} />
      {suffix && <Text style={[styles.numberSuffix, { color: colors.textMuted }]}>{suffix}</Text>}
    </View>
  )
}

interface FeetInchesFieldProps {
  label: string
  /** Whole inches, the API's unit; undefined until both boxes are filled. */
  value: number | undefined
  onChange: (height: number | undefined) => void
  error?: string
}

/**
 * An imperial height as two boxes, feet and inches. The form still holds whole
 * inches: they are split to show and joined when both are typed, so a height
 * with the inches left empty is an unanswered question, not five feet flat.
 */
export function FeetInchesField({ label, value, onChange, error }: FeetInchesFieldProps) {
  const [text, setText] = useState(() => feetText(value))
  const inchesRef = useRef<TextInput>(null)

  // A shell that re-seeds the draft (the profile page after a unit change)
  // hands back a new height; mirror it unless it is what the boxes already say.
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value !== undefined && value !== heightIn(text)) setText(feetText(value))
  }

  function change(patch: Partial<FeetText>) {
    const next = { ...text, ...patch }
    setText(next)
    onChange(heightIn(next))
  }

  return (
    <View style={styles.feetField}>
      <FieldLabel style={{ marginBottom: 8 }}>{label}</FieldLabel>
      <View style={fieldStyles.chipRow}>
        <View style={styles.numberField}>
          <NumberBox
            suffix="ft"
            hasError={!!error}
            accessibilityLabel={`${label}, feet`}
            value={text.feet}
            onChangeText={(raw) => {
              const feet = digits(raw, 1)
              change({ feet })
              // Feet are one digit, so the next thing to type is the inches.
              if (feet) inchesRef.current?.focus()
            }}
            placeholder="5"
            keyboardType="number-pad"
          />
        </View>
        <View style={styles.numberField}>
          <NumberBox
            suffix="in"
            hasError={!!error}
            inputRef={inchesRef}
            accessibilityLabel={`${label}, inches`}
            value={text.inches}
            onChangeText={(raw) => {
              const inches = digits(raw, 2)
              if (Number(inches) <= MAX_INCHES) change({ inches })
            }}
            placeholder="9"
            keyboardType="number-pad"
          />
        </View>
      </View>
      <FieldError
        message={error && `${label} must be between ${formatHeight(BOUNDS.height.imperial.min, 'imperial')} and ${formatHeight(BOUNDS.height.imperial.max, 'imperial')}`}
      />
    </View>
  )
}

type FeetText = { feet: string; inches: string }

function feetText(height: number | undefined): FeetText {
  if (height === undefined) return { feet: '', inches: '' }
  const { feet, inches } = splitFeet(height)
  return { feet: String(feet), inches: String(inches) }
}

function heightIn({ feet, inches }: FeetText): number | undefined {
  return feet && inches ? joinFeet(Number(feet), Number(inches)) : undefined
}

const digits = (raw: string, max: number) => raw.replace(/\D/g, '').slice(0, max)

interface TextFieldProps extends ComponentProps<typeof TextInput> {
  label: string
  error?: string
}

/** A full-width text input (name, email) in the same box as NumberField. */
export function TextField({ label, error, ...input }: TextFieldProps) {
  const { colors } = useTheme()
  return (
    <View style={styles.textField}>
      <FieldLabel style={{ marginBottom: 8 }}>{label}</FieldLabel>
      <View style={[styles.numberBox, { backgroundColor: colors.bgSurface }, !!error && { borderWidth: 1, borderColor: colors.error }]}>
        <TextInput
          {...input}
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          style={[styles.textInput, { color: colors.textPrimary }]}
        />
      </View>
      <FieldError message={error} />
    </View>
  )
}

interface ChipProps {
  label: string
  selected: boolean
  onPress: () => void
  /** lg: one of 2–3 wide options; sm: one of 4–5 with short labels; sq: a single digit. */
  size: 'sm' | 'lg' | 'sq'
}

/** A single-choice chip; a row of them is a radio group. */
export function Chip({ label, selected, onPress, size }: ChipProps) {
  const { colors } = useTheme()
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[styles.chip, size === 'sq' && styles.chipSquare, { backgroundColor: selected ? colors.primary : colors.bgSurface }]}
    >
      <Text style={[size === 'sm' ? styles.chipTextSm : styles.chipText, { color: selected ? colors.textButton : colors.textPrimary }]}>
        {label}
      </Text>
    </TouchableOpacity>
  )
}

/** The metric / imperial segment. Sits on one line with its label. */
export function UnitSwitch({ value, onChange }: { value: UnitSystem; onChange: (v: UnitSystem) => void }) {
  const { colors } = useTheme()
  return (
    <View style={styles.unitsRow}>
      <FieldLabel>Units</FieldLabel>
      <View style={[styles.unitTrack, { backgroundColor: withAlpha(colors.textMuted, 0.18) }]}>
        {UNIT_OPTIONS.map((option) => {
          const selected = value === option.value
          return (
            <TouchableOpacity
              key={option.value}
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.unitSeg, selected && { backgroundColor: colors.bgSurface }]}
            >
              <Text style={[styles.unitSegText, { color: selected ? colors.textPrimary : colors.textMuted }]}>
                {/* The app asks for a height in feet and inches; the web still asks in inches, which is what the hint says. */}
                {option.value === 'imperial' ? 'lbs · ft' : option.hint}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

export const fieldStyles = StyleSheet.create({
  chipRow: { flexDirection: 'row', gap: 10 },
  numberRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
})

const styles = StyleSheet.create({
  fieldLabel: { fontSize: 13, fontWeight: '600' },
  fieldHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  fieldValue: { fontSize: 13, fontWeight: '700' },
  fieldError: { fontSize: 12, marginTop: 6 },

  numberField: { flex: 1, minWidth: 0 },
  feetField: { marginBottom: 20 },
  textField: { marginBottom: 16 },
  numberBox: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 52, paddingHorizontal: 14, borderRadius: 14 },
  numberInput: { flex: 1, minWidth: 0, fontSize: 18, fontWeight: '700', padding: 0 },
  textInput: { flex: 1, minWidth: 0, fontSize: 16, padding: 0 },
  numberSuffix: { fontSize: 13 },

  chip: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 48, borderRadius: 14 },
  chipSquare: { height: 44, borderRadius: RADIUS.control },
  chipText: { fontSize: 15, fontWeight: '600' },
  chipTextSm: { fontSize: 13, fontWeight: '600' },

  unitsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  unitTrack: { flexDirection: 'row', padding: 3, borderRadius: RADIUS.control },
  unitSeg: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 9 },
  unitSegText: { fontSize: 13, fontWeight: '700' },
})
