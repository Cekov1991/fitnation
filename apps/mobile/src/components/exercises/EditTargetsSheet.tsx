import { useEffect, useState } from 'react'
import { StyleSheet, View, type TextInputProps } from 'react-native'
import { sanitizeDecimalText } from '@fit-nation/shared'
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
  onSave: (targets: ExerciseTargets) => void
  onClose: () => void
}

/** The sets, reps and weight of one exercise in a workout that hasn't started. */
export function EditTargetsSheet({ visible, name, targets, weightUnit, onSave, onClose }: EditTargetsSheetProps) {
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

  const save = () => {
    onSave({
      sets: parseInt(sets) || 0,
      minReps: parseInt(minReps) || 0,
      maxReps: parseInt(maxReps) || 0,
      // Without a unit there was no weight to fill in, so none is saved either.
      ...(weightUnit && { weight: parseFloat(weight) || null }),
    })
    onClose()
  }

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
      <View style={styles.buttons}>
        <Button label="Save" onPress={save} />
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
  buttons: { gap: 10, marginTop: 4 },
})
