import { memo, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react'
import { FlatList, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native'
import MaskedView from '@react-native-masked-view/masked-view'
import { LinearGradient } from 'expo-linear-gradient'
import { Minus, Plus, type LucideIcon } from 'lucide-react-native'
import { UNIT_OPTIONS, weightUnitLabel, withAlpha } from '@fit-nation/shared'
import type { UnitSystem } from '@fit-nation/shared'
import { RADIUS, SCREEN } from '../../constants/layout'
import { SHORT_PHONE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { tick } from '../../lib/haptics'
import { SCALE_BLOCK, clampWeight, openingWeight, sameSpot, weightScale } from '../../screens/Onboarding/weightScale'
import { Button } from '../ui/Button'
import { spotOf, type Spot } from './AnswerPill'
import { START } from './tokens'

export const WEIGHT_PICKER = {
  /** The number: a fifth of the screen wide, within reason; smaller on a short phone. */
  number: { share: 0.2, max: 80, short: 56 },
  step: 52,
  /** The ruler: points between two marks, and how tall they are. */
  mark: 12,
  markHeight: 24,
  tenHeight: 36,
  height: 66,
  pointer: { width: 4, height: 50 },
  /** Every so many marks the phone ticks. */
  tickEvery: 5,
} as const

interface WeightPickerProps {
  weight: number | undefined
  unit: UnitSystem
  onNext: (weight: number, unit: UnitSystem, from: Spot | null) => void
  onSkip: (unit: UnitSystem, from: Spot | null) => void
}

/** "How much do you weigh?": a ruler to slide, a minus and a plus for the last step, in the unit of the phone's country. */
export function WeightPicker({ weight, unit: startUnit, onNext, onSkip }: WeightPickerProps) {
  const { colors } = useTheme()
  const { width, height } = useWindowDimensions()
  const [unit, setUnit] = useState(startUnit)
  const [value, setValue] = useState(() => (weight === undefined ? openingWeight(startUnit) : clampWeight(weight, startUnit)))
  // Where the ruler was last opened: it is not drawn again for every number it passes.
  const [opensAt, setOpensAt] = useState(value)
  const ruler = useRef<RulerHandle>(null)
  const number = useRef<View>(null)
  const skip = useRef<View>(null)
  const { number: size } = WEIGHT_PICKER
  const fontSize = height < SHORT_PHONE ? size.short : Math.min(size.max, width * size.share)

  function step(by: 1 | -1) {
    const next = clampWeight(value + by, unit)
    tick()
    setValue(next)
    ruler.current?.moveTo(next)
  }

  function switchTo(next: UnitSystem) {
    if (next === unit) return
    tick()
    const spot = sameSpot(value, unit, next)
    setValue(spot)
    setOpensAt(spot)
    setUnit(next)
  }

  const spoken = `${value} ${weightUnitLabel(unit)}`
  return (
    <View style={styles.picker}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Body weight"
        accessibilityValue={{ text: spoken }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        style={styles.numberRow}
      >
        <StepButton icon={Minus} onPress={() => step(-1)} />
        <View ref={number} collapsable={false}>
          <Text maxFontSizeMultiplier={1} style={[styles.number, { fontSize, lineHeight: fontSize * 1.15, minWidth: fontSize * 1.8, color: colors.textPrimary }]}>
            {value}
          </Text>
        </View>
        <StepButton icon={Plus} onPress={() => step(1)} />
      </View>

      <View style={[styles.units, { backgroundColor: colors.bgSurface }]}>
        {UNIT_OPTIONS.map((option) => {
          const isOn = option.value === unit
          return (
            <TouchableOpacity
              key={option.value}
              onPress={() => switchTo(option.value)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={{ selected: isOn }}
              style={[styles.unit, isOn && { backgroundColor: colors.textPrimary }]}
            >
              <Text style={[styles.unitLabel, { color: isOn ? colors.bgBase : colors.textSecondary }]}>{weightUnitLabel(option.value)}</Text>
            </TouchableOpacity>
          )
        })}
      </View>

      <View style={styles.ruler} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {/* Another unit is another ruler, opened at its own number. */}
        <Ruler key={unit} ref={ruler} unit={unit} opensAt={opensAt} width={width} onChange={setValue} />
        <View pointerEvents="none" style={[styles.pointer, { backgroundColor: colors.secondary }]} />
      </View>

      <Button label="Next" onPress={() => spotOf(number.current, (from) => onNext(value, unit, from))} />
      <View ref={skip} collapsable={false}>
        <Button label="Skip" variant="ghost" size="sm" onPress={() => spotOf(skip.current, (from) => onSkip(unit, from))} />
      </View>
    </View>
  )
}

function StepButton({ icon: Icon, onPress }: { icon: LucideIcon; onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={[styles.step, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
      <Icon size={22} color={colors.textPrimary} strokeWidth={2.5} />
    </TouchableOpacity>
  )
}

interface RulerHandle {
  moveTo: (weight: number) => void
}

interface RulerProps {
  ref: Ref<RulerHandle>
  unit: UnitSystem
  opensAt: number
  width: number
  onChange: (weight: number) => void
}

const BLOCK_WIDTH = SCALE_BLOCK * WEIGHT_PICKER.mark

/** Slides under its pointer and stops on a mark. */
const Ruler = memo(function Ruler({ ref, unit, opensAt, width, onChange }: RulerProps) {
  const { colors } = useTheme()
  const { min, max } = weightScale(unit)
  const list = useRef<FlatList<number>>(null)
  // What the ruler points at: ahead of the state, which a fast slide outruns.
  const at = useRef(opensAt)
  const tens = useMemo(() => Array.from({ length: (max - min) / SCALE_BLOCK }, (_, i) => min + i * SCALE_BLOCK), [min, max])
  const offsetOf = (weight: number) => (weight - min) * WEIGHT_PICKER.mark
  const [opening] = useState({ x: offsetOf(opensAt), y: 0 })

  function moveTo(weight: number) {
    at.current = weight
    list.current?.scrollToOffset({ offset: offsetOf(weight), animated: false })
  }
  useImperativeHandle(ref, () => ({ moveTo }))

  function onSlide(x: number) {
    const weight = clampWeight(min + x / WEIGHT_PICKER.mark, unit)
    if (weight === at.current) return
    at.current = weight
    onChange(weight)
    if (weight % WEIGHT_PICKER.tickEvery === 0) tick()
  }

  const solid = colors.bgBase
  return (
    <MaskedView
      androidRenderingMode="hardware"
      style={styles.rulerList}
      maskElement={
        <LinearGradient
          colors={[withAlpha(solid, 0), solid, solid, withAlpha(solid, 0)]}
          locations={[0, 0.3, 0.7, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.fill}
        />
      }
    >
      <FlatList
        ref={list}
        horizontal
        data={tens}
        keyExtractor={String}
        renderItem={({ item }) => <Block from={item} color={colors.textPrimary} labelColor={colors.textSecondary} />}
        getItemLayout={(_, index) => ({ length: BLOCK_WIDTH, offset: width / 2 + index * BLOCK_WIDTH, index })}
        ListFooterComponent={<Ten value={max} color={colors.textPrimary} labelColor={colors.textSecondary} />}
        contentContainerStyle={{ paddingHorizontal: width / 2 }}
        initialScrollIndex={Math.min(tens.length - 1, Math.floor((opensAt - min) / SCALE_BLOCK))}
        contentOffset={opening}
        onContentSizeChange={() => list.current?.scrollToOffset({ offset: offsetOf(at.current), animated: false })}
        snapToInterval={WEIGHT_PICKER.mark}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => onSlide(e.nativeEvent.contentOffset.x)}
      />
    </MaskedView>
  )
})

interface BlockProps {
  from: number
  color: string
  labelColor: string
}

/** Ten marks, the first one tall and numbered. */
const Block = memo(function Block({ from, color, labelColor }: BlockProps) {
  return (
    <View style={styles.block}>
      <Ten value={from} color={color} labelColor={labelColor} />
      {Array.from({ length: SCALE_BLOCK - 1 }, (_, i) => (
        <View key={i} style={[styles.mark, { left: (i + 1) * WEIGHT_PICKER.mark - 1, backgroundColor: withAlpha(color, 0.3) }]} />
      ))}
    </View>
  )
})

function Ten({ value, color, labelColor }: { value: number; color: string; labelColor: string }) {
  return (
    <View style={styles.ten}>
      <View style={[styles.mark, styles.tenMark, { backgroundColor: color }]} />
      <Text maxFontSizeMultiplier={1.2} style={[styles.tenLabel, { color: labelColor }]}>{value}</Text>
    </View>
  )
}

const LABEL_WIDTH = 60

const styles = StyleSheet.create({
  fill: { flex: 1 },
  picker: { gap: 12 },
  numberRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  number: { fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] },
  step: {
    width: WEIGHT_PICKER.step,
    height: WEIGHT_PICKER.step,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  units: { flexDirection: 'row', alignSelf: 'center', gap: 4, padding: 4, borderRadius: RADIUS.control },
  unit: { minWidth: 62, minHeight: 40, borderRadius: RADIUS.control - 4, alignItems: 'center', justifyContent: 'center' },
  unitLabel: { fontSize: 14, fontWeight: '700' },

  // Edge to edge: the ruler goes on past both sides of the screen.
  ruler: { height: WEIGHT_PICKER.height, marginHorizontal: -SCREEN.paddingX, marginBottom: 4 },
  rulerList: { height: WEIGHT_PICKER.height },
  pointer: {
    position: 'absolute',
    top: 0,
    left: '50%',
    marginLeft: -WEIGHT_PICKER.pointer.width / 2,
    width: WEIGHT_PICKER.pointer.width,
    height: WEIGHT_PICKER.pointer.height,
    borderRadius: RADIUS.pill,
  },
  block: { width: BLOCK_WIDTH, height: WEIGHT_PICKER.height },
  mark: { position: 'absolute', top: 0, width: 2, height: WEIGHT_PICKER.markHeight },
  ten: { position: 'absolute', top: 0, left: 0 },
  tenMark: { left: -1, height: WEIGHT_PICKER.tenHeight },
  tenLabel: { position: 'absolute', top: 44, left: -LABEL_WIDTH / 2, width: LABEL_WIDTH, textAlign: 'center', fontSize: 12 },
})
