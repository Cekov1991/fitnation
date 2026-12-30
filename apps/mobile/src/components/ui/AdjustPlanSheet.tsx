import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { BackHandler, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { Easing, useAnimatedStyle } from 'react-native-reanimated'
import {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetModal,
  BottomSheetScrollView,
  useBottomSheetTimingConfigs,
} from '@gorhom/bottom-sheet'
import type { BottomSheetBackdropProps, BottomSheetFooterProps } from '@gorhom/bottom-sheet'
import { ChevronDown } from 'lucide-react-native'
import {
  DEFAULT_SPLIT_FOCUS,
  DEFAULT_TRAINING_STYLES,
  FITNESS_GOAL_OPTIONS,
  SPLIT_FOCUS_OPTIONS,
  TRAINING_DAYS_OPTIONS,
  TRAINING_EXPERIENCE_OPTIONS,
  WORKOUT_DURATION_OPTIONS,
  equipmentToSave,
  labelFor,
  selectableEquipment,
  useEquipmentTypes,
} from '@fit-nation/shared'
import type {
  FitnessGoal,
  ProgramResource,
  RegeneratePlanInput,
  SplitFocus,
  TrainingExperience,
  UserProfileResource,
} from '@fit-nation/shared'
import { SCREEN } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { useInOut } from '../../hooks/useInOut'
import { Big } from './Big'
import { Button } from './Button'
import { Choice } from './Choice'
import { PILL } from './Pill'
import { PillRow } from './PillRow'

/** The five profile fields the server builds a plan from. All are required. */
export interface PlanProfileSettings {
  fitness_goal: FitnessGoal
  training_experience: TrainingExperience
  training_days_per_week: number
  split_focus: SplitFocus
  workout_duration_minutes: number
}

export interface AdjustPlanInput {
  /**
   * Saved to the profile before the plan is regenerated. `equipment_types` is
   * the Equipment Selection: null (nothing ticked) means Full gym.
   */
  profile: PlanProfileSettings & { equipment_types: string[] | null }
  /** Sent with the regenerate request itself. */
  plan: RegeneratePlanInput
}

interface AdjustPlanSheetProps {
  visible: boolean
  onClose: () => void
  onConfirm: (input: AdjustPlanInput) => void
  /** Current values; preselected every time the sheet opens. */
  profile: UserProfileResource | null
  /** The plan a refresh replaces; named in the note above the button. */
  program: ProgramResource | null
  isLoading: boolean
  /** Shown above the buttons; a toast would be hidden under the sheet. */
  error?: string | null
}

type Setting = 'goal' | 'experience' | 'days' | 'duration' | 'focus' | 'equipment'

const DAYS = TRAINING_DAYS_OPTIONS.map(({ value, label }) => ({ value, label: String(value), spoken: label }))

/**
 * Everything that shapes the personalised plan, in one full-height sheet that
 * slides up from the bottom and swipes down to close: the five profile
 * settings the plan is generated from and the Equipment Selection (several).
 * A setting opens in place, one at a time.
 * Nothing is saved until "Refresh Plan"; closing discards the changes.
 */
export function AdjustPlanSheet({
  visible,
  onClose,
  onConfirm,
  profile,
  program,
  isLoading,
  error,
}: AdjustPlanSheetProps) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const sheetRef = useRef<BottomSheetModal>(null)
  // The library unmounts the sheet itself on a swipe-down; a second dismiss()
  // on top of that leaves it half-dismissed and deaf to the next present().
  // So present/dismiss only on real transitions, tracked here.
  const isPresentedRef = useRef(false)
  const equipmentSeededRef = useRef(false)
  const snapPoints = useMemo(() => ['100%'], [])
  // A page-sized sheet should glide, not snap: the library's default spring
  // lands in about a quarter of a second, which reads as abrupt at this size.
  const animationConfigs = useBottomSheetTimingConfigs({ duration: 420, easing: Easing.out(Easing.cubic) })
  const { data: equipmentTypes = [] } = useEquipmentTypes(DEFAULT_TRAINING_STYLES[0])

  const [goal, setGoal] = useState<FitnessGoal | null>(null)
  const [experience, setExperience] = useState<TrainingExperience | null>(null)
  const [days, setDays] = useState<number | null>(null)
  const [duration, setDuration] = useState<number | null>(null)
  const [focus, setFocus] = useState<SplitFocus>(DEFAULT_SPLIT_FOCUS)
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([])
  const [open, setOpen] = useState<Setting | null>(null)
  // Measured so the rows can scroll clear of the footer that floats over them.
  const [footerHeight, setFooterHeight] = useState(0)

  useEffect(() => {
    if (visible && !isPresentedRef.current) {
      // Start from the profile as it is at the moment of opening.
      setGoal(profile?.fitness_goal ?? null)
      setExperience(profile?.training_experience ?? null)
      setDays(profile?.training_days_per_week ?? null)
      setDuration(profile?.workout_duration_minutes ?? null)
      // A stored null means Balanced, so the row opens on the focus the
      // member's program is actually built from, never blank.
      setFocus(profile?.split_focus ?? DEFAULT_SPLIT_FOCUS)
      equipmentSeededRef.current = false
      setSelectedEquipment([])
      setOpen(null)
      isPresentedRef.current = true
      sheetRef.current?.present()
    } else if (!visible && isPresentedRef.current) {
      sheetRef.current?.dismiss()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- profile is read only at open time
  }, [visible])

  // The Equipment Selection opens on the stored one, narrowed to the chips on
  // offer. The list can arrive after the sheet opens, so seed once per opening,
  // as soon as it is there, and never again over the member's edits.
  useEffect(() => {
    if (!visible || equipmentSeededRef.current || equipmentTypes.length === 0) return
    equipmentSeededRef.current = true
    setSelectedEquipment(selectableEquipment(profile?.equipment_types, equipmentTypes))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- profile is read only at open time
  }, [visible, equipmentTypes])

  const handleDismissed = useCallback(() => {
    isPresentedRef.current = false
    onClose()
  }, [onClose])

  // The Android back button closes the sheet.
  useEffect(() => {
    if (!visible) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose()
      return true
    })
    return () => sub.remove()
  }, [visible, onClose])

  const toggleIn = (list: string[], code: string) =>
    list.includes(code) ? list.filter((c) => c !== code) : [...list, code]

  const isComplete = goal != null && experience != null && days != null && duration != null
  const canConfirm = isComplete && !isLoading

  const handleConfirm = useCallback(() => {
    if (!isComplete) return
    onConfirm({
      profile: {
        fitness_goal: goal,
        training_experience: experience,
        training_days_per_week: days,
        split_focus: focus,
        workout_duration_minutes: duration,
        equipment_types: equipmentToSave(profile?.equipment_types, equipmentSeededRef.current, selectedEquipment),
      },
      plan: {
        // Style picker is hidden; every plan is bodybuilding.
        training_styles: [...DEFAULT_TRAINING_STYLES],
      },
    })
  }, [isComplete, goal, experience, days, duration, focus, selectedEquipment, profile, onConfirm])

  // The grabber and the title form the handle, so a downward drag closes the
  // sheet only from up there. Dragging the settings themselves does nothing —
  // a page-sized sheet that closed from anywhere felt like it could slip away.
  const renderHandle = useCallback(
    () => (
      <View style={styles.header}>
        <View style={[styles.grabber, { backgroundColor: colors.border }]} />
        <Big>Customize Your Plan</Big>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Your plan is rebuilt from these settings.
        </Text>
      </View>
    ),
    [colors],
  )

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior="close" opacity={0.55} />
    ),
    [],
  )

  // ─── Row values ───
  const experienceOption = TRAINING_EXPERIENCE_OPTIONS.find((o) => o.value === experience)
  const focusOption = SPLIT_FOCUS_OPTIONS.find((o) => o.value === focus) ?? SPLIT_FOCUS_OPTIONS[0]
  const equipmentNames = equipmentTypes.filter((eq) => selectedEquipment.includes(eq.code)).map((eq) => eq.name)
  const equipmentValue =
    equipmentNames.length === 0
      ? 'Any equipment'
      : equipmentNames.length <= 3
        ? equipmentNames.join(', ')
        : `${equipmentNames.slice(0, 2).join(', ')} +${equipmentNames.length - 2} more`

  const workoutCount = program?.workout_templates?.length ?? 0
  const note = program
    ? `This will replace the ${workoutCount} workout${workoutCount === 1 ? '' : 's'} in ${program.name}.` +
      ((program.progress_percentage ?? 0) > 0 ? ' Your progress in it starts over.' : '')
    : 'A new plan is generated from these settings.'

  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props} bottomInset={insets.bottom}>
        <View
          onLayout={(e) => setFooterHeight(e.nativeEvent.layout.height)}
          style={[styles.footer, { backgroundColor: colors.bgSurface }]}
        >
          {error ? (
            <Text style={[styles.note, { color: colors.error }]}>{error}</Text>
          ) : (
            <Text style={[styles.note, { color: colors.textSecondary }]}>{note}</Text>
          )}
          <Button
            label="Refresh Plan"
            loading={isLoading}
            disabled={!canConfirm}
            onPress={handleConfirm}
          />
          <Button label="Cancel" variant="secondary" disabled={isLoading} onPress={onClose} />
        </View>
      </BottomSheetFooter>
    ),
    [insets.bottom, colors, error, note, canConfirm, isLoading, handleConfirm, onClose],
  )

  const row = (setting: Setting) => ({
    open: open === setting,
    onToggle: () => setOpen((now) => (now === setting ? null : setting)),
  })

  return (
    <>
      <BottomSheetModal
        ref={sheetRef}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        animationConfigs={animationConfigs}
        enablePanDownToClose
        enableContentPanningGesture={false}
        topInset={insets.top}
        onDismiss={handleDismissed}
        backdropComponent={renderBackdrop}
        handleComponent={renderHandle}
        footerComponent={renderFooter}
        backgroundStyle={{ backgroundColor: colors.bgSurface, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}
      >
        <View style={styles.sheet}>
          <BottomSheetScrollView
            style={styles.rows}
            contentContainerStyle={[styles.rowsContent, { paddingBottom: footerHeight + 16 }]}
          >
            <SettingRow label="Goal" value={labelFor(FITNESS_GOAL_OPTIONS, goal) || 'Select'} {...row('goal')}>
              {FITNESS_GOAL_OPTIONS.map((o) => (
                <Choice key={o.value} onSurface label={o.label} detail={o.description} selected={goal === o.value} onPress={() => setGoal(o.value)} />
              ))}
            </SettingRow>
            <SettingRow label="Experience" value={experienceOption?.label ?? 'Select'} {...row('experience')}>
              {TRAINING_EXPERIENCE_OPTIONS.map((o) => (
                <Choice key={o.value} onSurface label={o.label} detail={o.detail} selected={experience === o.value} onPress={() => setExperience(o.value)} />
              ))}
            </SettingRow>
            <SettingRow label="Days per week" value={days == null ? 'Select' : String(days)} {...row('days')}>
              <PillRow round onSurface options={DAYS} selected={days} onSelect={setDays} />
            </SettingRow>
            <SettingRow label="Workout duration" value={labelFor(WORKOUT_DURATION_OPTIONS, duration) || 'Select'} {...row('duration')}>
              <PillRow onSurface options={WORKOUT_DURATION_OPTIONS} selected={duration} onSelect={setDuration} />
            </SettingRow>
            <SettingRow label="Split Focus" value={focusOption.label} {...row('focus')}>
              {SPLIT_FOCUS_OPTIONS.map((o) => (
                <Choice key={o.value} onSurface label={o.label} detail={o.description} selected={focus === o.value} onPress={() => setFocus(o.value)} />
              ))}
            </SettingRow>
            <SettingRow label="Equipment" value={equipmentValue} {...row('equipment')}>
              {/* Keeps its place, so that the first choice doesn't move the pills under the finger */}
              <Text style={[styles.hint, { color: colors.textSecondary, opacity: equipmentNames.length === 0 ? 1 : 0 }]}>
                Choose what you have to limit the plan to it.
              </Text>
              <PillRow
                multi
                onSurface
                options={equipmentTypes.map((eq) => ({ value: eq.code, label: eq.name }))}
                selected={selectedEquipment}
                onSelect={(code) => setSelectedEquipment((prev) => toggleIn(prev, code))}
              />
            </SettingRow>
          </BottomSheetScrollView>
        </View>
      </BottomSheetModal>
    </>
  )
}

interface SettingRowProps {
  label: string
  value: string
  open: boolean
  onToggle: () => void
  children: ReactNode
}

/**
 * One setting: its name, the current value, and what it can be when it is open.
 * The options slide open and closed, so that one closes while the next opens
 * and nothing jumps. Closed, they are not drawn at all.
 */
function SettingRow({ label, value, open, onToggle, children }: SettingRowProps) {
  const { colors } = useTheme()
  // How high the options are is known once they are drawn; the way in waits for that.
  const [height, setHeight] = useState(0)
  const { there, at } = useInOut(open, height > 0)
  const fold = useAnimatedStyle(() => ({ height: at.value * height }))
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${at.value * 180}deg` }] }))
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <TouchableOpacity
        onPress={onToggle}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        accessibilityState={{ expanded: open }}
        style={styles.head}
      >
        <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
        <Text style={[styles.value, { color: colors.textSecondary }]}>{value}</Text>
        <Animated.View style={turn}>
          <ChevronDown size={20} color={colors.textSecondary} />
        </Animated.View>
      </TouchableOpacity>
      {there && (
        <Animated.View
          // On their way out they can't be touched or read out any more
          pointerEvents={open ? 'auto' : 'none'}
          accessibilityElementsHidden={!open}
          importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
          style={[styles.fold, fold]}
        >
          <View style={styles.options} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
            {children}
          </View>
        </Animated.View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  header: { paddingHorizontal: SCREEN.paddingX, paddingTop: 10, paddingBottom: 8 },
  grabber: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, marginBottom: 16 },
  subtitle: { ...TYPE.body, marginTop: 4 },
  rows: { flex: 1 },
  rowsContent: { paddingHorizontal: SCREEN.paddingX },
  row: { borderBottomWidth: StyleSheet.hairlineWidth },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingVertical: 8 },
  label: TYPE.name,
  value: { ...TYPE.second, flex: 1, textAlign: 'right' },
  fold: { overflow: 'hidden' },
  // As high as they are, whatever the fold around them shows of it
  options: { position: 'absolute', top: 0, left: 0, right: 0, gap: PILL.gap, paddingTop: 4, paddingBottom: 16 },
  hint: TYPE.second,
  footer: { paddingHorizontal: SCREEN.paddingX, paddingTop: 12, paddingBottom: 12, gap: 8 },
  note: { ...TYPE.second, marginBottom: 4 },
})
