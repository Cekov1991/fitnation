import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { StyleSheet, type LayoutChangeEvent } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { MOVE } from '../../constants/motion'
import { leavingOf, movesOf, restsOf, withLeaving, type Leaving, type Move, type Rest, type Spot } from './softListMoves'

/**
 * A short stack of items that changes without a jump: a new one unfolds, one
 * that goes folds away, one that turns into something else does so while its
 * height changes, and the `stepping` face glides down to the next place. What
 * stands below makes room, or stays exactly where it is.
 *
 * Give every item a `place` that lasts and a `face` for what it shows there.
 * An item nothing has happened to is laid out like any other view; only one
 * that moves is given a height, and only until it has arrived.
 */
export interface SoftItem extends Spot {
  node: ReactNode
}

interface SoftListProps {
  items: SoftItem[]
  /** Space under every item. */
  gap: number
  /** The face that glides down to the next place, see `movesOf`. */
  stepping?: string
  /** Every item knows its height: where each will come to rest, from the top of the list. */
  onMeasured?: (rests: Record<string, Rest>) => void
}

const keyOf = (spot: Spot) => `${spot.place}:${spot.face}`

export function SoftList({ items, gap, stepping, onMeasured }: SoftListProps) {
  // The list as it was last drawn, and how tall each face in it is.
  const drawn = useRef<SoftItem[] | null>(null)
  const heights = useRef(new Map<string, number>())
  const [leaving, setLeaving] = useState<Leaving<SoftItem>[]>([])

  const before = drawn.current ?? items
  const moves = movesOf(before, items, stepping)
  const justLeft = leavingOf(before, items)
  // Those that just left, and earlier ones still folding (unless they came back).
  const out =
    justLeft.length === 0 && leaving.every((spot) => !items.some((item) => item.place === spot.place))
      ? leaving
      : [
          ...leaving.filter((spot) => ![...items, ...justLeft].some((other) => other.place === spot.place)),
          ...justLeft,
        ]

  const itemsRef = useRef(items)
  itemsRef.current = items
  const onMeasuredRef = useRef(onMeasured)
  onMeasuredRef.current = onMeasured

  useLayoutEffect(() => {
    drawn.current = items
    if (out !== leaving) setLeaving(out)
    // Only what is drawn: a face that comes back is measured again.
    const shown = new Set([...items, ...out].map(keyOf))
    for (const key of heights.current.keys()) if (!shown.has(key)) heights.current.delete(key)
  })

  const measured = useCallback((key: string, height: number) => {
    heights.current.set(key, height)
    const rests = restsOf(itemsRef.current, (spot) => heights.current.get(keyOf(spot)))
    if (rests) onMeasuredRef.current?.(rests)
  }, [])

  const gone = useCallback((key: string) => {
    setLeaving((prev) => prev.filter((spot) => keyOf(spot) !== key))
  }, [])

  return (
    <>
      {withLeaving(items, out).map((item) => {
        const at = items.indexOf(item)
        const was = before.find((spot) => spot.place === item.place)
        const above = before[before.findIndex((spot) => spot.place === item.place) - 1]
        return (
          <Item
            // A new face is a new view: it starts from where the old one was.
            key={keyOf(item)}
            id={keyOf(item)}
            gap={gap}
            leaving={at === -1}
            move={at === -1 ? 'still' : moves[at]}
            was={was && { node: was.node, height: heights.current.get(keyOf(was)) }}
            aboveHeight={above && heights.current.get(keyOf(above))}
            onMeasured={measured}
            onGone={gone}
          >
            {item.node}
          </Item>
        )
      })}
    </>
  )
}

interface ItemProps {
  id: string
  gap: number
  leaving: boolean
  move: Move
  /** What stood at this place before, and its height. */
  was?: { node: ReactNode; height?: number }
  /** Height of what stood one place higher: the item itself, when it steps down. */
  aboveHeight?: number
  onMeasured: (id: string, height: number) => void
  onGone: (id: string) => void
  children: ReactNode
}

/** No height of its own: as tall as what is in it. */
const NATURAL = -1

interface Start {
  /** Height it starts with. */
  height: number
  /** How far above its place it starts. */
  above: number
  /** What was here, fading away: over the new face, or under it while that slides over. */
  ghost: { node: ReactNode; under: boolean } | null
  hidden: boolean
}

/** Where an item begins, decided once, when it is first drawn. */
function startOf({ move, was, aboveHeight }: Pick<ItemProps, 'move' | 'was' | 'aboveHeight'>): Start | null {
  if (move === 'unfold') return { height: 0, above: 0, ghost: null, hidden: true }
  if (!was || was.height === undefined) return null
  if (move === 'turn') return { height: was.height, above: 0, ghost: { node: was.node, under: false }, hidden: false }
  if (move === 'step' && aboveHeight !== undefined) {
    return { height: aboveHeight, above: was.height, ghost: { node: was.node, under: true }, hidden: false }
  }
  return null
}

function Item({ id, gap, leaving, move, was, aboveHeight, onMeasured, onGone, children }: ItemProps) {
  const still = useReducedMotion()
  const [start] = useState(() => (still ? null : startOf({ move, was, aboveHeight })))
  const [moving, setMoving] = useState(start !== null)
  const natural = useRef<number | null>(null)

  const height = useSharedValue(start ? start.height : NATURAL)
  const above = useSharedValue(start ? start.above : 0)
  const seen = useSharedValue(start?.hidden ? 0 : 1)
  const ghost = useSharedValue(1)

  const arrived = useCallback(() => setMoving(false), [])

  const glideTo = useCallback(
    (to: number) => {
      height.value = withTiming(to, MOVE.in, (finished) => {
        'worklet'
        if (!finished) return
        height.value = NATURAL
        scheduleOnRN(arrived)
      })
    },
    [height, arrived]
  )

  // The card's way down and the fades don't wait for a measurement.
  useEffect(() => {
    if (!start) return
    above.value = withTiming(0, MOVE.in)
    seen.value = withTiming(1, MOVE.in)
    // Under the card on its way down it goes with that; over another face it's quickly gone.
    ghost.value = withTiming(0, start.ghost?.under ? MOVE.in : MOVE.fade)
  }, [start, above, seen, ghost])

  const handleLayout = (e: LayoutChangeEvent) => {
    const now = e.nativeEvent.layout.height
    if (now === natural.current) return
    natural.current = now
    onMeasured(id, now)
    if (moving && !leaving) glideTo(now)
  }

  // Folding away, and back again when it returns before it was gone.
  const wasLeaving = useRef(false)
  useEffect(() => {
    if (leaving === wasLeaving.current) return
    wasLeaving.current = leaving
    if (!leaving) {
      seen.value = withTiming(1, MOVE.in)
      if (natural.current !== null) glideTo(natural.current)
      return
    }
    setMoving(true)
    seen.value = withTiming(0, MOVE.out)
    // From where it is now: it may have been unfolding still.
    if (height.value === NATURAL && natural.current !== null) height.value = natural.current
    height.value = withTiming(0, MOVE.out, (finished) => {
      'worklet'
      if (finished) scheduleOnRN(onGone, id)
    })
  }, [leaving, height, seen, glideTo, onGone, id])

  const box = useAnimatedStyle(() => ({ height: height.value === NATURAL ? 'auto' : height.value }))
  const face = useAnimatedStyle(() => ({
    opacity: seen.value,
    transform: [{ translateY: -above.value }],
  }))
  const fading = useAnimatedStyle(() => ({ opacity: ghost.value }))

  const old = moving && !leaving ? start?.ghost : null
  // The card on its way down starts outside its place, so that one is not cut off.
  const cut = moving && !old?.under

  return (
    <Animated.View pointerEvents={leaving ? 'none' : 'auto'} style={[cut && styles.cut, box]}>
      {old?.under && (
        <Animated.View pointerEvents="none" style={[styles.under, { paddingBottom: gap }, fading]}>
          {old.node}
        </Animated.View>
      )}
      <Animated.View onLayout={handleLayout} style={[{ paddingBottom: gap }, face]}>
        {children}
      </Animated.View>
      {old && !old.under && (
        <Animated.View pointerEvents="none" style={[styles.over, { paddingBottom: gap }, fading]}>
          {old.node}
        </Animated.View>
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  cut: { overflow: 'hidden' },
  under: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  over: { position: 'absolute', left: 0, right: 0, top: 0 },
})
