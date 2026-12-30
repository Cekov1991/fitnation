import { memo, useCallback, useEffect, useRef, type ReactNode } from 'react'
import { ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native'
import { countCompletedSlots, withAlpha } from '@fit-nation/shared'
import type { SessionExerciseDetail } from '@fit-nation/shared'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { Image } from 'expo-image'
import { Dumbbell, Plus } from 'lucide-react-native'
import { SCREEN } from '../../constants/layout'
import { MOVE } from '../../constants/motion'
import { useTheme } from '../../context/ThemeContext'
import { isComing, rowKey } from '../../lib/comingExercise'
import { glide } from '../../lib/glide'

interface ExerciseNavTabsProps {
  exercises: SessionExerciseDetail[]
  currentIndex: number
  onSelect: (index: number) => void
  /** Held down, a photo opens that exercise's menu, which need not be the current one's. */
  onOpenMenu: (detail: SessionExerciseDetail) => void
  onAddExercise: () => void
}

/** The small photos: their size, the space between two, and the ring around the one that is open. */
export const EXERCISE_STRIP = { thumb: 50, gap: 10, radius: 13, ring: 58, ringRadius: 17, line: 3 } as const

const STEP = EXERCISE_STRIP.thumb + EXERCISE_STRIP.gap

/** The line under a photo: it grows to the next set instead of jumping there. */
function SetsBar({ progress, color }: { progress: number; color: string }) {
  const done = useSharedValue(progress)
  useEffect(() => {
    done.value = glide(progress, MOVE.in)
  }, [progress, done])
  const fill = useAnimatedStyle(() => ({ width: `${done.value * 100}%` }))
  return <Animated.View style={[styles.fill, { backgroundColor: color }, fill]} />
}

function Thumb({ image }: { image?: string | null }) {
  const { colors } = useTheme()
  return image ? (
    <Image source={{ uri: image }} style={styles.thumb} contentFit="cover" cachePolicy="memory-disk" transition={0} />
  ) : (
    <View style={[styles.thumb, styles.middle, { backgroundColor: colors.bgSurface }]}>
      <Dumbbell size={20} color={colors.primary} />
    </View>
  )
}

/**
 * The strip as a picture, before the workout is there: the first exercise open
 * and nothing logged. It looks the same and does nothing, which makes it twice
 * as quick to draw while the page has to come up with the tap.
 */
export function ExerciseStripStill({ exercises }: { exercises: SessionExerciseDetail[] }) {
  const { colors } = useTheme()
  return (
    <View pointerEvents="none" style={[styles.row, styles.still]}>
      {exercises.map(({ session_exercise: row }, index) => (
        <View key={row.id}>
          <View style={index > 0 && styles.resting}>
            <Thumb image={row.exercise?.image} />
          </View>
          <View style={[styles.line, { backgroundColor: withAlpha(colors.textPrimary, 0.12) }]} />
        </View>
      ))}
      <View style={[styles.thumb, styles.middle, styles.add, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
        <Plus size={20} color={colors.textPrimary} />
      </View>
      <View style={[styles.ring, { borderColor: colors.primary }]} />
    </View>
  )
}

/** Something that takes its place in the strip while it is looked at: a new exercise grows in, the plus moves over. */
function Arrives({ from, children }: { from: 'nothing' | 'before' | null; children: ReactNode }) {
  // Only how it comes; a later draw changes nothing.
  const how = useRef(from).current
  const p = useSharedValue(how ? 0 : 1)
  useEffect(() => {
    p.value = glide(1, MOVE.in)
  }, [p])
  const comes = useAnimatedStyle(() =>
    how === 'nothing'
      ? { opacity: p.value, transform: [{ scale: 0.5 + p.value / 2 }] }
      : { transform: [{ translateX: how === 'before' ? (p.value - 1) * STEP : 0 }] }
  )
  return <Animated.View style={comes}>{children}</Animated.View>
}

interface ExerciseTabProps {
  detail: SessionExerciseDetail
  index: number
  isActive: boolean
  onSelect: (index: number) => void
  onOpenMenu: (detail: SessionExerciseDetail) => void
}

/**
 * Drawn again only when something in it changes. A logged set changes one tab,
 * and the open card waits with its glide until the whole strip is drawn.
 */
const ExerciseTab = memo(function ExerciseTab({ detail, index, isActive, onSelect, onOpenMenu }: ExerciseTabProps) {
  const { colors } = useTheme()
  const { exercise, target_sets } = detail.session_exercise
  const target = target_sets ?? 0
  const logged = countCompletedSlots(detail.logged_sets, target)

  return (
    <TouchableOpacity
      onPress={() => onSelect(index)}
      onLongPress={() => onOpenMenu(detail)}
      disabled={isComing(detail.session_exercise.id)}
      activeOpacity={0.7}
      hitSlop={{ left: EXERCISE_STRIP.gap / 2, right: EXERCISE_STRIP.gap / 2, top: 8, bottom: 8 }}
      accessibilityRole="tab"
      accessibilityLabel={`${exercise?.name ?? `Exercise ${index + 1}`}, ${logged} of ${target} sets`}
      accessibilityState={{ selected: isActive }}
    >
      <View style={!isActive && styles.resting}>
        <Thumb image={exercise?.image} />
      </View>
      <View style={[styles.line, { backgroundColor: withAlpha(colors.textPrimary, 0.12) }]}>
        <SetsBar progress={target > 0 ? Math.min(1, logged / target) : 0} color={colors.done} />
      </View>
    </TouchableOpacity>
  )
})

/** The workout's exercises as small photos: tap one to go there, or the plus to add another. */
export const ExerciseNavTabs = memo(function ExerciseNavTabs({
  exercises,
  currentIndex,
  onSelect,
  onOpenMenu,
  onAddExercise,
}: ExerciseNavTabsProps) {
  const { colors } = useTheme()
  const { width } = useWindowDimensions()
  const scrollRef = useRef<ScrollView>(null)

  // Tapping is not the only way to another exercise, so the open one is
  // brought into view however the index changed: tap, Next, removal. Centred
  // from the known sizes, and never past either end, or the strip would bounce.
  useEffect(() => {
    if (currentIndex < 0 || currentIndex >= exercises.length) return
    const content = SCREEN.paddingX * 2 + (exercises.length + 1) * STEP - EXERCISE_STRIP.gap
    const centred = SCREEN.paddingX + STEP * currentIndex - (width - EXERCISE_STRIP.thumb) / 2
    scrollRef.current?.scrollTo({ x: Math.min(Math.max(0, centred), Math.max(0, content - width)), animated: true })
  }, [currentIndex, exercises.length, width])

  const at = useSharedValue(currentIndex)
  // Where the ring is going. It leaves with the tap; the page needs a moment to be drawn.
  const aim = useRef(currentIndex)
  useEffect(() => {
    if (aim.current === currentIndex) return
    aim.current = currentIndex
    at.value = glide(currentIndex, MOVE.in)
  }, [currentIndex, at])
  const select = useCallback(
    (index: number) => {
      if (index === aim.current) return
      aim.current = index
      at.value = glide(index, MOVE.in)
      onSelect(index)
    },
    [at, onSelect]
  )
  const ring = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * STEP }] }))

  const add = useCallback(() => onAddExercise(), [onAddExercise])

  // One more than before: it is seen coming in at the end, so the strip goes there.
  const count = exercises.length
  const before = useRef(count)
  const grew = count > before.current
  useEffect(() => {
    if (count > before.current) scrollRef.current?.scrollToEnd({ animated: true })
    before.current = count
  }, [count])

  if (exercises.length === 0) return null

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      style={styles.strip}
      contentContainerStyle={styles.row}
    >
      {exercises.map((detail, index) => (
        <Arrives key={rowKey('session', detail.session_exercise.id)} from={grew && index >= before.current ? 'nothing' : null}>
          <ExerciseTab detail={detail} index={index} isActive={index === currentIndex} onSelect={select} onOpenMenu={onOpenMenu} />
        </Arrives>
      ))}
      <Arrives key={`add ${count}`} from={grew ? 'before' : null}>
        <TouchableOpacity
          onPress={add}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Add Exercise"
          style={[styles.thumb, styles.middle, styles.add, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Plus size={20} color={colors.textPrimary} />
        </TouchableOpacity>
      </Arrives>
      <Animated.View pointerEvents="none" style={[styles.ring, { borderColor: colors.primary }, ring]} />
    </ScrollView>
  )
})

const RING_OUT = (EXERCISE_STRIP.ring - EXERCISE_STRIP.thumb) / 2

const styles = StyleSheet.create({
  strip: { flexGrow: 0 },
  row: { alignItems: 'flex-start', gap: EXERCISE_STRIP.gap, paddingHorizontal: SCREEN.paddingX, paddingTop: 14 },
  still: { flexDirection: 'row' },
  thumb: { width: EXERCISE_STRIP.thumb, height: EXERCISE_STRIP.thumb, borderRadius: EXERCISE_STRIP.radius },
  middle: { alignItems: 'center', justifyContent: 'center' },
  resting: { opacity: 0.62 },
  add: { borderWidth: 1 },
  line: { height: EXERCISE_STRIP.line, borderRadius: 2, marginTop: 7, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 2 },
  ring: {
    position: 'absolute',
    left: SCREEN.paddingX - RING_OUT,
    top: 14 - RING_OUT,
    width: EXERCISE_STRIP.ring,
    height: EXERCISE_STRIP.ring,
    borderRadius: EXERCISE_STRIP.ringRadius,
    borderWidth: 2,
  },
})
