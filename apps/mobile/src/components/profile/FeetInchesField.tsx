import { useRef, useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { BOUNDS, MAX_INCHES, formatHeight, joinFeet, splitFeet } from '@fit-nation/shared'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Input } from '../ui/Input'
import { SectionLabel } from '../ui/SectionLabel'

interface FeetInchesFieldProps {
  label: string
  /** Whole inches, the API's unit; undefined until both boxes are filled. */
  value: number | undefined
  onChange: (height: number | undefined) => void
  error?: string
}

/**
 * An imperial height as two fields, feet and inches. The form still holds whole
 * inches: they are split to show and joined when both are typed, so a height
 * with the inches left empty is an unanswered question, not five feet flat.
 */
export function FeetInchesField({ label, value, onChange, error }: FeetInchesFieldProps) {
  const { colors } = useTheme()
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
    <View style={styles.wrap}>
      <SectionLabel>{label}</SectionLabel>
      <View style={styles.line}>
        <View style={styles.half}>
          <Input
            flush
            rightElement={<Text style={[styles.unit, { color: colors.textSecondary }]}>ft</Text>}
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
        <View style={styles.half}>
          <Input
            flush
            rightElement={<Text style={[styles.unit, { color: colors.textSecondary }]}>in</Text>}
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
      {!!error && (
        <Text style={[styles.error, { color: colors.error }]}>
          {`${label} must be between ${formatHeight(BOUNDS.height.imperial.min, 'imperial')} and ${formatHeight(BOUNDS.height.imperial.max, 'imperial')}`}
        </Text>
      )}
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

const styles = StyleSheet.create({
  wrap: { marginBottom: 18 },
  line: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  unit: TYPE.body,
  error: { fontSize: 13, lineHeight: 18, marginTop: 6 },
})
