import { useEffect, useState } from 'react'
import { StyleSheet, Text, View, type TextInputProps } from 'react-native'
import { sanitizeDecimalText } from '@fit-nation/shared'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { SlideUpSheet } from '../ui/SlideUpSheet'

export interface ExerciseTargets {
  sets: number
  minReps: number
  maxReps: number
  /** Null when nothing is to be shown for it yet. */
  weight?: number | null
}

interface EditTargetsSheetProps {
  visible: boolean
  /** Whose targets they are. */
  name: string
  targets: ExerciseTargets
  /** With a unit there is a weight to fill in as well. */
  weightUnit?: string
  saving: boolean
  /** Said here and not in a toast, which would be under this sheet. */
  error?: string | null
  onSave: (targets: ExerciseTargets) => void
  onClose: () => void
}

/** The sets, reps and weight of one exercise in a workout that hasn't started. */
export function EditTargetsSheet({ visible, name, targets, weightUnit, saving, error, onSave, onClose }: EditTargetsSheetProps) {
  const { colors } = useTheme()
  const [sets, setSets] = useState('')
  const [minReps, setMinReps] = useState('')
  const [maxReps, setMaxReps] = useState('')
  const [weight, setWeight] = useState('')

  // Filled in when it opens; from then on it is what someone types.
  useEffect(() => {
    if (!visible) return
    setSets(String(targets.sets))
    setMinReps(String(targets.minReps))
    setMaxReps(String(targets.maxReps))
    // Raw, not formatWeight: it rounds, and this text is written back on save.
    setWeight(targets.weight != null ? String(targets.weight) : '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const save = () =>
    onSave({
      sets: parseInt(sets) || 0,
      minReps: parseInt(minReps) || 0,
      maxReps: parseInt(maxReps) || 0,
      weight: parseFloat(weight) || 0,
    })

  return (
    <SlideUpSheet visible={visible} onClose={onClose} hasField titleSize="big" title="Edit Exercise" message={name}>
      <View style={styles.line}>
        <Field label="Sets" value={sets} onChangeText={setSets} />
        <Field label="Min Reps" value={minReps} onChangeText={setMinReps} />
        <Field label="Max Reps" value={maxReps} onChangeText={setMaxReps} />
      </View>
      {weightUnit && (
        <Field
          label={`Weight (${weightUnit})`}
          value={weight}
          onChangeText={(text) => setWeight(sanitizeDecimalText(text))}
          keyboardType="decimal-pad"
        />
      )}
      {!!error && <Text style={[styles.error, { color: colors.error }]}>{error}</Text>}
      <View style={styles.buttons}>
        <Button label={saving ? 'Saving...' : 'Save'} loading={saving} disabled={saving} onPress={save} />
        <Button label="Cancel" variant="secondary" onPress={onClose} />
      </View>
    </SlideUpSheet>
  )
}

function Field(props: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Input onSurface keyboardType="number-pad" selectTextOnFocus accessibilityLabel={props.label} {...props} style={styles.number} />
    </View>
  )
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', gap: 10, marginTop: 18 },
  field: { flexGrow: 1, flexBasis: 0 },
  number: { textAlign: 'center', fontSize: 18, fontWeight: '700' },
  error: { ...TYPE.second, fontWeight: '600', marginBottom: 12 },
  buttons: { gap: 10, marginTop: 4 },
})
