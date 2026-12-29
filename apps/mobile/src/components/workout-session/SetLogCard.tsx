import { useRef } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import type { TextInput } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Timer, MoreVertical, Info, History, Sparkles, TrendingDown, TrendingUp } from 'lucide-react-native'
import type { LucideIcon } from 'lucide-react-native'
import { useTheme } from '../../context/ThemeContext'
import { useStableCallback } from '../../hooks/useStableCallback'
import { Button } from '../ui/Button'
import type { WeightUnit } from '@fit-nation/shared'
import { withAlpha, firstWeightHelp, formatWeight, sanitizeDecimalText } from '@fit-nation/shared'
import { draftWeight } from './draftWeight'
import { setLogHints } from './setLogHints'
import type { WeightBadge } from './setLogHints'
import { StepperField, DEFAULT_WEIGHT_STEP } from './StepperField'

/**
 * PROTOTYPE (variant D of the logging-screen prototype): the weight/reps
 * keyboard inputs are replaced by − / + steppers so a set is logged without
 * typing, and the ⓘ button opens the exercise-info sheet that now holds the
 * reference blocks. The hint row is collapsed to one line under the controls.
 */
export const SET_LOG_HINT = { text: 12, icon: 12, chipRadius: 8, chipPaddingX: 8, chipPaddingY: 4, gap: 10, rowGap: 4 } as const

/**
 * Room for the badge beside "Weight" and for the "Last …" chip, also in a set
 * that has none: the card is as tall for every set, because it glides from one
 * to the next and what stands under it stays where it is.
 */
const ROOM = { badge: 20, chip: 25 } as const

const WEIGHT_BADGE: Record<WeightBadge, { label: string; Icon: LucideIcon }> = {
  estimated: { label: 'Estimated', Icon: Sparkles },
  raised: { label: 'Raised', Icon: TrendingUp },
  lowered: { label: 'Lowered', Icon: TrendingDown },
}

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
  /** There was a last time, so some set of this exercise says "Last …". */
  roomForLast?: boolean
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
  roomForLast = false,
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

  // The "Last …" chip, identical under either column.
  const renderHintChip = (label: string) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: SET_LOG_HINT.chipPaddingX,
        paddingVertical: SET_LOG_HINT.chipPaddingY,
        borderRadius: SET_LOG_HINT.chipRadius,
        backgroundColor: colors.imageScrim,
      }}
    >
      <History size={SET_LOG_HINT.icon} color={colors.textButton} strokeWidth={2.5} />
      <Text style={{ fontSize: SET_LOG_HINT.text, fontWeight: '700', color: colors.textButton }}>{label}</Text>
    </View>
  )

  return (
    <LinearGradient
      colors={[colors.primary, colors.secondary]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        borderRadius: 24,
        padding: 20,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
        elevation: 8,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            fontWeight: '700',
            color: withAlpha(colors.textButton, 0.902),
          }}
        >
          Set {setNumber}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {onOpenInfo && (
            <TouchableOpacity
              onPress={onOpenInfo}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: withAlpha(colors.textButton, 0.18),
              }}
            >
              <Info size={16} color={colors.textButton} />
              {infoAttention && (
                <View
                  style={{
                    position: 'absolute',
                    top: -2,
                    right: -2,
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: colors.warning,
                  }}
                />
              )}
            </TouchableOpacity>
          )}
          {onOpenMenu && (
            <TouchableOpacity
              onPress={onOpenMenu}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: withAlpha(colors.textButton, 0.18),
              }}
            >
              <MoreVertical size={16} color={colors.textButton} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 14 }}>
        {allowWeightLogging && (
          <View style={{ flex: 1 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                minHeight: ROOM.badge,
                marginBottom: 8,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: withAlpha(colors.textButton, 0.902) }}>
                Weight · ±{formatWeight(step)}
              </Text>
              {weightBadge && (() => {
                const { label, Icon } = WEIGHT_BADGE[weightBadge]
                return (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 3,
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: SET_LOG_HINT.chipRadius,
                      backgroundColor: withAlpha(colors.textButton, 0.18),
                    }}
                  >
                    <Icon size={11} color={colors.textButton} strokeWidth={2.5} />
                    <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textButton }}>{label}</Text>
                  </View>
                )
              })()}
            </View>
            <StepperField
              value={weight}
              onChangeText={typeWeight}
              onStep={bumpWeight}
              unit={weightUnit}
              keyboardType="decimal-pad"
              inputRef={weightInput}
              placeholder={defaultWeight == null ? '--' : formatWeight(defaultWeight)}
            />
            {hints.weight?.last && (
              <View style={{ flexDirection: 'row', marginTop: 8 }}>{renderHintChip(hints.weight.last)}</View>
            )}
          </View>
        )}

        <View style={{ flex: 1 }}>
          <View style={{ justifyContent: 'center', minHeight: allowWeightLogging ? ROOM.badge : undefined, marginBottom: 8 }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: withAlpha(colors.textButton, 0.902) }}>Reps</Text>
          </View>
          <StepperField
            value={reps}
            onChangeText={typeReps}
            onStep={bumpReps}
            unit="reps"
            keyboardType="number-pad"
            placeholder={defaultReps > 0 ? defaultReps.toString() : '0'}
          />
          {(hints.reps.note || hints.reps.last) && (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                columnGap: SET_LOG_HINT.gap,
                rowGap: SET_LOG_HINT.rowGap,
                minHeight: roomForLast ? ROOM.chip : undefined,
                marginTop: 8,
              }}
            >
              {hints.reps.last && renderHintChip(hints.reps.last)}
              {hints.reps.note && (
                <Text style={{ flexShrink: 1, fontSize: SET_LOG_HINT.text, fontWeight: '500', color: withAlpha(colors.textButton, 0.902) }}>
                  {hints.reps.note}
                </Text>
              )}
            </View>
          )}
        </View>
      </View>

      {/* Also after the first set: the card keeps its height on its way to the next one. */}
      {allowWeightLogging && choosesWeight && (
        <Text style={{ marginTop: 12, fontSize: SET_LOG_HINT.text, fontWeight: '600', color: withAlpha(colors.textButton, 0.902) }}>
          {firstWeightHelp(goalMinReps, goalMaxReps, defaultWeight != null)}
        </Text>
      )}

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
        {/* No pending state: useLogSet is optimistic, so by the time a request
            is in flight this card already belongs to the *next* set. A spinner
            here would sit on a set nobody has logged, and disabling the button
            would stop a fast user logging back-to-back sets. It is disabled only
            when there is no count to log: a first-time total-reps exercise
            opens at 0, and a silent no-op tap read as a broken button. Without a
            weight it says so and opens the box: a 0 logged by accident would be
            next time's suggestion, and a 0 is never raised. */}
        <Button
          variant="onBrand"
          label={needsWeight ? 'Pick a Weight' : 'Log Set'}
          onPress={needsWeight ? () => weightInput.current?.focus() : onLog}
          disabled={currentReps <= 0}
          style={{ flex: 1 }}
        />
        {showTimerButton && onStartTimer && (
          // Greyed from outside: a touchable that is turned off blinks back to full first.
          <View style={{ opacity: timerRunning ? 0.5 : 1 }}>
            <TouchableOpacity
              onPress={onStartTimer}
              disabled={timerRunning}
              activeOpacity={0.75}
              style={{
                paddingHorizontal: 18,
                paddingVertical: 16,
                borderRadius: 18,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: withAlpha(colors.textButton, 0.18),
                borderWidth: 2,
                borderColor: withAlpha(colors.textButton, 0.302),
              }}
            >
              <Timer size={22} color={colors.textButton} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </LinearGradient>
  )
}
