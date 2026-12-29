import { useRef } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import type { TextInput } from 'react-native'
import { Info, MoreVertical, Timer } from 'lucide-react-native'
import type { WeightUnit } from '@fit-nation/shared'
import { firstWeightHelp, formatWeight, sanitizeDecimalText } from '@fit-nation/shared'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { useStableCallback } from '../../hooks/useStableCallback'
import { Button } from '../ui/Button'
import { RoundButton } from '../ui/RoundButton'
import { draftWeight } from './draftWeight'
import { SetBox, SetDot } from './SetBox'
import { setLogHints } from './setLogHints'
import type { WeightBadge } from './setLogHints'
import { StepperField, DEFAULT_WEIGHT_STEP } from './StepperField'

/**
 * The open set: weight and reps with − / + (a tap on the number types it), and
 * Log Set. The ⓘ opens the exercise-info sheet, which holds the reference
 * blocks. It is as tall for every set of an exercise, because it glides from
 * one to the next and what stands under it stays where it is: a badge, a
 * "Last …" that only some sets have, never adds a line.
 */
const WEIGHT_BADGE: Record<WeightBadge, string> = { estimated: 'Estimated', raised: 'Raised', lowered: 'Lowered' }

interface SetLogCardProps {
  setNumber: number
  /** Draft values as strings, still owned by the screen; empty means "use the default", or nothing yet when there is none. */
  weight: string
  reps: string
  onWeightChange: (v: string) => void
  onRepsChange: (v: string) => void
  onLog: () => void
  onStartTimer?: () => void
  /** When provided, shows a ⋯ menu on the active set (used to remove the last set). */
  onOpenMenu?: () => void
  /** Opens the exercise-info sheet (last session, best set, progression). */
  onOpenInfo?: () => void
  /** True while the progression banner in the sheet still wants an answer. */
  infoAttention?: boolean
  /** Null when there is no weight to suggest: the card then asks for one, and does not log without it. */
  defaultWeight: number | null
  /** Nothing to go on for this exercise: the card helps with the weight, all the first time through. */
  choosesWeight?: boolean
  defaultReps: number
  /** One tap on − / + moves the weight by this much. */
  weightStep?: number | null
  allowWeightLogging: boolean
  goalMinReps: number
  goalMaxReps: number
  /** Where the suggested weight comes from; null shows no badge. */
  weightBadge?: WeightBadge | null
  /** Last session's set in this slot, for the "last time" line. */
  previousWeight?: number | null
  previousReps?: number | null
  totalRepsTarget?: number | null
  showTimerButton?: boolean
  /** A rest is running: the timer button stays in its place, but has nothing to start. */
  timerRunning?: boolean
  /** Required so a missed call site is a compile error. */
  weightUnit: WeightUnit
}

export function SetLogCard({
  setNumber,
  weight,
  reps,
  onWeightChange,
  onRepsChange,
  onLog,
  onStartTimer,
  onOpenMenu,
  onOpenInfo,
  infoAttention = false,
  defaultWeight,
  choosesWeight = false,
  defaultReps,
  weightStep,
  allowWeightLogging,
  goalMinReps,
  goalMaxReps,
  weightBadge = null,
  previousWeight,
  previousReps,
  totalRepsTarget,
  showTimerButton = false,
  timerRunning = false,
  weightUnit,
}: SetLogCardProps) {
  const { colors } = useTheme()
  const weightInput = useRef<TextInput>(null)

  // The stepper's centre is a tappable input: the suggestion shows as a
  // placeholder until the user steps or types, and both paths write the same
  // draft, so Log Set records whatever is on screen either way.
  const currentWeight = draftWeight(weight, defaultWeight)
  const parsedReps = parseInt(reps, 10)
  const currentReps = isNaN(parsedReps) || parsedReps <= 0 ? defaultReps : parsedReps
  const step = weightStep && weightStep > 0 ? weightStep : DEFAULT_WEIGHT_STEP
  const needsWeight = allowWeightLogging && currentWeight == null

  // The same functions for every set, so a stepper is drawn again only when its own number changes.
  const bumpWeight = useStableCallback((dir: 1 | -1) => {
    // There is nothing below an empty box: a − there would write a 0 nobody meant.
    if (currentWeight == null && dir === -1) return
    const next = Math.max(0, +((currentWeight ?? 0) + dir * step).toFixed(2))
    onWeightChange(formatWeight(next))
  })
  const bumpReps = useStableCallback((dir: 1 | -1) => {
    onRepsChange(String(Math.max(1, currentReps + dir)))
  })
  const typeWeight = useStableCallback((text: string) => onWeightChange(sanitizeDecimalText(text)))
  const typeReps = useStableCallback(onRepsChange)

  const hints = setLogHints({
    allowWeightLogging,
    weightUnit,
    goalMinReps,
    goalMaxReps,
    totalRepsTarget,
    previousWeight,
    previousReps,
  })

  return (
    <SetBox
      title={`Set ${setNumber}`}
      note={hints.weight?.last ?? hints.reps.last}
      actions={
        <>
          {onOpenInfo && <SetDot icon={Info} label="Exercise Info" attention={infoAttention} onPress={onOpenInfo} />}
          {onOpenMenu && <SetDot icon={MoreVertical} label="Set Options" onPress={onOpenMenu} />}
        </>
      }
    >
      {allowWeightLogging && (
        <StepperField
          label="Weight"
          hint={`±${formatWeight(step)}`}
          tag={weightBadge ? WEIGHT_BADGE[weightBadge] : undefined}
          value={weight}
          onChangeText={typeWeight}
          onStep={bumpWeight}
          unit={weightUnit}
          keyboardType="decimal-pad"
          inputRef={weightInput}
          placeholder={defaultWeight == null ? '--' : formatWeight(defaultWeight)}
        />
      )}
      <StepperField
        label="Reps"
        hint={hints.reps.note ?? undefined}
        value={reps}
        onChangeText={typeReps}
        onStep={bumpReps}
        keyboardType="number-pad"
        placeholder={defaultReps > 0 ? defaultReps.toString() : '0'}
      />

      {/* Also after the first set: the card keeps its height on its way to the next one. */}
      {allowWeightLogging && choosesWeight && (
        <Text style={[styles.help, { color: colors.textSecondary }]}>
          {firstWeightHelp(goalMinReps, goalMaxReps, defaultWeight != null)}
        </Text>
      )}

      <View style={styles.log}>
        {/* No pending state: useLogSet is optimistic, so by the time a request
            is in flight this card already belongs to the *next* set. A spinner
            here would sit on a set nobody has logged, and disabling the button
            would stop a fast user logging back-to-back sets. It is disabled only
            when there is no count to log: a first-time total-reps exercise
            opens at 0, and a silent no-op tap read as a broken button. Without a
            weight it says so and opens the box: a 0 logged by accident would be
            next time's suggestion, and a 0 is never raised. */}
        <Button
          label={needsWeight ? 'Pick a Weight' : 'Log Set'}
          onPress={needsWeight ? () => weightInput.current?.focus() : onLog}
          disabled={currentReps <= 0}
          style={styles.fill}
        />
        {showTimerButton && onStartTimer && (
          // Greyed from outside: a touchable that is turned off blinks back to full first.
          <View style={{ opacity: timerRunning ? 0.4 : 1 }}>
            <RoundButton
              beside
              onSurface
              icon={Timer}
              iconSize={22}
              label="Start rest timer"
              onPress={onStartTimer}
              disabled={timerRunning}
              style={styles.solid}
            />
          </View>
        )}
      </View>
    </SetBox>
  )
}

const styles = StyleSheet.create({
  help: { ...TYPE.second, marginTop: 4 },
  log: { flexDirection: 'row', gap: 10, marginTop: 8 },
  fill: { flex: 1 },
  solid: { opacity: 1 },
})
