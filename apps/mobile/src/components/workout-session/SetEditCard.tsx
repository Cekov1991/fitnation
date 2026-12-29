import { StyleSheet, View } from 'react-native'
import type { WeightUnit } from '@fit-nation/shared'
import { formatWeight, sanitizeDecimalText } from '@fit-nation/shared'
import { Button } from '../ui/Button'
import { SetBox } from './SetBox'
import { StepperField, DEFAULT_WEIGHT_STEP } from './StepperField'

interface SetEditCardProps {
  setNumber: number
  /** The logged values as strings; editing starts from them, so never empty. */
  weight: string
  reps: string
  onWeightChange: (v: string) => void
  onRepsChange: (v: string) => void
  onSave: () => void
  onCancel: () => void
  allowWeightLogging: boolean
  /** One tap on − / + moves the weight by this much (the equipment step). */
  weightStep?: number | null
  /** Required so a missed call site is a compile error. */
  weightUnit: WeightUnit
}

export function SetEditCard({
  setNumber,
  weight,
  reps,
  onWeightChange,
  onRepsChange,
  onSave,
  onCancel,
  allowWeightLogging,
  weightStep,
  weightUnit,
}: SetEditCardProps) {
  const step = weightStep && weightStep > 0 ? weightStep : DEFAULT_WEIGHT_STEP
  const bumpWeight = (dir: 1 | -1) => {
    const current = parseFloat(weight)
    const base = isNaN(current) ? 0 : current
    onWeightChange(formatWeight(Math.max(0, +(base + dir * step).toFixed(2))))
  }
  const bumpReps = (dir: 1 | -1) => {
    const current = parseInt(reps, 10)
    const base = isNaN(current) ? 0 : current
    onRepsChange(String(Math.max(1, base + dir)))
  }

  return (
    <SetBox title={`Edit Set ${setNumber}`}>
      {allowWeightLogging && (
        <StepperField
          label="Weight"
          hint={`±${formatWeight(step)}`}
          value={weight}
          onChangeText={(t) => onWeightChange(sanitizeDecimalText(t))}
          onStep={bumpWeight}
          unit={weightUnit}
          keyboardType="decimal-pad"
        />
      )}
      <StepperField label="Reps" value={reps} onChangeText={onRepsChange} onStep={bumpReps} keyboardType="number-pad" />
      <View style={styles.buttons}>
        <Button variant="secondary" label="Cancel" onPress={onCancel} style={styles.fill} />
        <Button label="Save" onPress={onSave} style={styles.fill} />
      </View>
    </SetBox>
  )
}

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', gap: 10, marginTop: 8 },
  fill: { flex: 1 },
})
