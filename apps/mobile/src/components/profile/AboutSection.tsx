import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { heightUnitLabel, weightUnitLabel, parseDecimalText, sanitizeDecimalText, UNIT_OPTIONS } from '@fit-nation/shared'
import type { UnitSystem } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { Input } from '../ui/Input'
import { PillRow } from '../ui/PillRow'
import { SectionLabel } from '../ui/SectionLabel'
import { FeetInchesField } from './FeetInchesField'
import type { ProfileDraft, SectionErrors } from './profileSections'

const GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
] as const

// The app asks for a height in feet and inches; the web still asks in inches, which is what the hint says.
const UNITS = UNIT_OPTIONS.map(({ value, hint }) => ({ value, label: value === 'imperial' ? 'lbs · ft' : hint }))

interface AboutSectionProps {
  draft: ProfileDraft
  onChange: (patch: ProfileDraft) => void
  errors?: SectionErrors
}

/**
 * "A bit about you" — units, age, height, weight, gender. The
 * question is the page's title.
 *
 * Height and weight are typed in the unit shown and sent with `unit_system` in
 * the same request; the API converts. Weight is held as raw text so a
 * half-pound ("154.5") survives typing. Units come before the numbers in the
 * layout because they decide what the numbers mean; an imperial height is asked
 * in feet and inches.
 */
export function AboutSection({ draft, onChange, errors = {} }: AboutSectionProps) {
  const { colors } = useTheme()
  const unitSystem: UnitSystem = draft.unit_system ?? 'metric'
  const isImperial = unitSystem === 'imperial'
  const [weightText, setWeightText] = useState(() => (draft.weight != null ? String(draft.weight) : ''))

  // A shell that re-seeds the draft (the profile page after a unit change)
  // hands back a new weight; mirror it unless the person is mid-keystroke on
  // the same value.
  const draftWeight = draft.weight != null ? String(draft.weight) : ''
  const [seenWeight, setSeenWeight] = useState(draftWeight)
  if (draftWeight !== seenWeight) {
    setSeenWeight(draftWeight)
    if (parseDecimalText(weightText) !== draft.weight) setWeightText(draftWeight)
  }

  function handleWeightChange(raw: string) {
    const text = sanitizeDecimalText(raw)
    setWeightText(text)
    onChange({ weight: parseDecimalText(text) ?? undefined })
  }

  return (
    <View>
      <View style={styles.pills}>
        <SectionLabel>Units</SectionLabel>
        <PillRow options={UNITS} selected={unitSystem} onSelect={(unit_system) => onChange({ unit_system })} />
      </View>

      <Input
        label="Age"
        accessibilityLabel="Age"
        value={draft.age?.toString() ?? ''}
        onChangeText={(v) => onChange({ age: parseInt(v) || undefined })}
        placeholder="25"
        keyboardType="numeric"
        error={errors.age}
      />
      {isImperial ? (
        <FeetInchesField label="Height" value={draft.height} onChange={(height) => onChange({ height })} error={errors.height} />
      ) : (
        <Input
          label={`Height (${heightUnitLabel(unitSystem)})`}
          accessibilityLabel="Height"
          value={draft.height?.toString() ?? ''}
          onChangeText={(v) => onChange({ height: parseInt(v) || undefined })}
          placeholder="175"
          keyboardType="numeric"
          error={errors.height}
        />
      )}
      <Input
        label={`Weight (${weightUnitLabel(unitSystem)})`}
        accessibilityLabel="Weight"
        value={weightText}
        onChangeText={handleWeightChange}
        placeholder={isImperial ? '154' : '70'}
        keyboardType="decimal-pad"
        error={errors.weight}
      />

      <SectionLabel>Gender</SectionLabel>
      <PillRow options={GENDERS} selected={draft.gender ?? null} onSelect={(gender) => onChange({ gender })} />
      {!!errors.gender && <Text style={[styles.error, { color: colors.error }]}>{errors.gender}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  pills: { marginBottom: 18 },
  error: { fontSize: 13, lineHeight: 18, marginTop: 6 },
})
