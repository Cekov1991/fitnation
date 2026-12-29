import { useEffect, useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { ArrowUp } from 'lucide-react-native'
import { formatWeight, weightUnitLabel, withAlpha } from '@fit-nation/shared'
import type { FitnessGoal, UnitSystem } from '@fit-nation/shared'
import { RADIUS, SCREEN, SECTION_GAP } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'
import { bump, tick } from '../../lib/haptics'
import { EXAMPLE, climb, climbLine, type ClimbWeek } from '../../screens/Onboarding/climb'
import { EASE, POP } from './motion'
import { Rise } from './Rise'
import { Say } from './Say'

/** Under the bars: the week numbers. */
const FOOT = 22
/** A bar bounces above its height; this much more of it waits below the line. */
const SPARE = 1.24

interface ClimbSceneProps {
  goal: FitnessGoal | undefined
  unit: UnitSystem
  /** Why it is still standing there, once the climb is over and the plan is not. */
  notice: string | null
  onEnd: () => void
}

/**
 * While the plan is made: one weight, week by week. It stays until every rep
 * is done, then it goes up, which is what the app will do for them.
 */
export function ClimbScene({ goal, unit, notice, onEnd }: ClimbSceneProps) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const [{ weeks, step, duration }] = useState(() => climb(goal, unit))
  const [reached, setReached] = useState(0)
  const [area, setArea] = useState({ width: 0, height: 0 })
  const now = weeks[Math.max(0, reached - 1)]

  const end = useRef(onEnd)
  end.current = onEnd
  useEffect(() => {
    const timers = weeks.map((week) =>
      setTimeout(() => {
        setReached(week.week)
        if (week.goesUp) bump()
        else tick()
      }, week.at),
    )
    timers.push(setTimeout(() => end.current(), duration))
    return () => timers.forEach(clearTimeout)
  }, [weeks, duration])

  const numberSize = Math.min(area.height * 0.23, area.width * 0.25)
  return (
    <Rise duration={400} style={[styles.scene, { paddingBottom: insets.bottom + SECTION_GAP * 2 }]}>
      <View
        style={styles.area}
        onLayout={(e) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {area.height > 0 && (
          <>
            <View style={styles.bars}>
              {weeks.map((week) => (
                <Bar key={week.week} week={week} step={step} isUp={week.week <= reached} full={area.height - FOOT} />
              ))}
            </View>
            <Text maxFontSizeMultiplier={1.2} style={[styles.exercise, { color: colors.textPrimary }]}>Example: {EXAMPLE.exercise}</Text>
            <RollingNumber value={formatWeight(now.weight)} unit={weightUnitLabel(unit)} size={numberSize} />
            <HeavierChip isOn={reached > 0 && now.goesUp} />
          </>
        )}
      </View>
      <Say>{climbLine(goal)}</Say>
      {notice && <Text style={[styles.notice, { color: colors.warning }]}>{notice}</Text>}
    </Rise>
  )
}

function Bar({ week, step, isUp, full }: { week: ClimbWeek; step: number; isUp: boolean; full: number }) {
  const { colors } = useTheme()
  const still = useReducedMotion()
  const height = week.height * full
  const up = useSharedValue(0)
  useEffect(() => {
    if (isUp) up.value = still ? 1 : withTiming(1, { duration: 520, easing: POP })
  }, [isUp, still, up])
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.value) * height * 1.02 }] }))
  const label = useAnimatedStyle(() => ({ opacity: Math.min(1, up.value), transform: [{ translateY: (1 - up.value) * 10 }] }))
  const color = week.goesUp ? colors.secondary : colors.primary

  return (
    <View style={styles.column}>
      <View style={[styles.window, { height: full }]}>
        <Animated.View style={[styles.bar, { top: full - height, height: height * SPARE }, rise]}>
          <LinearGradient colors={[color, withAlpha(color, 0.55)]} style={styles.fill} />
        </Animated.View>
      </View>
      {week.goesUp && (
        <Animated.Text maxFontSizeMultiplier={1.2} style={[styles.step, { bottom: FOOT + height + 5, color: colors.secondary }, label]}>
          +{formatWeight(step)}
        </Animated.Text>
      )}
      <Text maxFontSizeMultiplier={1.2} style={[styles.week, { color: isUp ? colors.textPrimary : colors.textMuted }]}>{week.week}</Text>
    </View>
  )
}

/** The weight itself: the old one leaves upwards, the new one comes up into its place. */
function RollingNumber({ value, ...look }: { value: string; unit: string; size: number }) {
  const [shown, setShown] = useState({ value, before: null as string | null })
  if (shown.value !== value) setShown({ value, before: shown.value })
  return (
    <View>
      {shown.before !== null && <Roll key={`${shown.before} out`} value={shown.before} from={0} to={-0.52} fades="out" duration={240} {...look} />}
      <Roll key={shown.value} value={shown.value} from={shown.before === null ? 0 : 0.58} to={0} fades="in" duration={440} {...look} />
    </View>
  )
}

/** One weight with its unit, on its way in or out. */
function Roll({ value, unit, size, from, to, fades, duration }: {
  value: string
  unit: string
  size: number
  /** Where it starts and ends, in heights of the number. */
  from: number
  to: number
  fades: 'in' | 'out'
  duration: number
}) {
  const { colors } = useTheme()
  const still = useReducedMotion()
  const gone = useSharedValue(still || from === to ? 1 : 0)
  useEffect(() => {
    gone.value = withTiming(1, { duration, easing: fades === 'in' ? POP : EASE })
  }, [duration, fades, gone])
  const roll = useAnimatedStyle(() => ({
    opacity: fades === 'in' ? Math.min(1, gone.value) : 1 - gone.value,
    transform: [{ translateY: (from + (to - from) * gone.value) * size }],
  }))
  return (
    <Animated.View style={[styles.numberRow, fades === 'out' && styles.leaving, roll]}>
      <Text maxFontSizeMultiplier={1} style={[styles.number, { fontSize: size, lineHeight: size * 1.15, color: colors.textPrimary }]}>{value}</Text>
      <Text maxFontSizeMultiplier={1} style={[styles.unit, { fontSize: size * 0.32, color: colors.textSecondary }]}>{unit}</Text>
    </Animated.View>
  )
}

function HeavierChip({ isOn }: { isOn: boolean }) {
  const { colors } = useTheme()
  const on = useSharedValue(0)
  useEffect(() => {
    on.value = withTiming(isOn ? 1 : 0, isOn ? { duration: 420, easing: POP } : { duration: 180, easing: EASE })
  }, [isOn, on])
  const pop = useAnimatedStyle(() => ({
    opacity: Math.min(1, on.value * 2),
    transform: [{ translateY: (1 - on.value) * 8 }, { scale: 0.86 + on.value * 0.14 }],
  }))
  return (
    <Animated.View style={[styles.chip, { backgroundColor: colors.secondary }, pop]}>
      <ArrowUp size={14} color={colors.bgBase} strokeWidth={4} />
      <Text maxFontSizeMultiplier={1.2} style={[styles.chipLabel, { color: colors.bgBase }]}>Ready to go heavier</Text>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scene: { flex: 1, paddingHorizontal: SCREEN.paddingX, paddingTop: SECTION_GAP },
  area: { flex: 1, minHeight: 150, marginBottom: SECTION_GAP + 8 },

  exercise: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  numberRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  number: { fontWeight: '800', letterSpacing: -2, fontVariant: ['tabular-nums'] },
  leaving: { position: 'absolute', left: 0, top: 0 },
  unit: { fontWeight: '700' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 6,
    paddingVertical: 6,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: RADIUS.pill,
  },
  chipLabel: { fontSize: 14, fontWeight: '700' },

  bars: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', gap: 8 },
  column: { flex: 1 },
  // The bars come up from behind the line their week numbers stand on.
  window: { overflow: 'hidden' },
  bar: { position: 'absolute', left: 0, right: 0, borderRadius: 9, overflow: 'hidden' },
  step: { position: 'absolute', left: -14, right: -14, textAlign: 'center', fontSize: 14, fontWeight: '700' },
  week: { height: FOOT, paddingTop: 4, textAlign: 'center', fontSize: 12 },

  notice: { fontSize: 14, lineHeight: 20, marginTop: 8 },
})
