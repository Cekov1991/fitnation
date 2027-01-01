import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, type WithTimingConfig } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { MOVE } from '../../constants/motion'
import { glide } from '../../lib/glide'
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
  /**
   * The face that glides down to the next place, see `movesOf`. It stays one
   * and the same view on its way: building the set card anew kept a phone busy
   * for 0.1 s after every logged set. So it should be as tall for every place.
   */
  stepping?: string
  /** Every item knows its height: where each will come to rest, from the top of the list. */
  onMeasured?: (rests: Record<string, Rest>) => void
}

/** An item with the view it is drawn in. */
type Drawn = SoftItem & { view: string }

const keyOf = (spot: Spot) => `${spot.place}:${spot.face}`

export function SoftList({ items, gap, stepping, onMeasured }: SoftListProps) {
  // The list as it was last drawn, and how tall each face in it is.
  const drawn = useRef<{ items: Drawn[]; trip: number } | null>(null)
  const heights = useRef(new Map<string, number>())
  const [leaving, setLeaving] = useState<Leaving<Drawn>[]>([])

  const last = drawn.current
  const moves = movesOf(last?.items ?? items, items, stepping)
  const placeOf = (list?: Spot[]) => list?.find((spot) => spot.face === stepping)?.place
  // It came to another place, but not by stepping down: that is another view.
  const sameTrip = !last || moves.includes('step') || placeOf(last.items) === placeOf(items)
  const trip = (last?.trip ?? 0) + (sameTrip ? 0 : 1)

  // A new face is a new view, which starts from where the old one was.
  const now = items.map((item): Drawn => ({ ...item, view: item.face === stepping ? `${stepping} ${trip}` : keyOf(item) }))
  const before = last?.items ?? now
  const justLeft = leavingOf(before, now)
  // Those that just left, and earlier ones still folding (unless they came back).
  const out =
    justLeft.length === 0 && leaving.every((spot) => !now.some((item) => item.place === spot.place))
      ? leaving
      : [
          ...leaving.filter((spot) => ![...now, ...justLeft].some((other) => other.place === spot.place)),
          ...justLeft,
        ]

  const nowRef = useRef(now)
  nowRef.current = now
  const onMeasuredRef = useRef(onMeasured)
  onMeasuredRef.current = onMeasured

  useLayoutEffect(() => {
    // The view that stepped down is not measured again: it is as tall as it was.
    const step = moves.indexOf('step')
    const tall = step === -1 ? undefined : heights.current.get(keyOf(before[before.findIndex((spot) => spot.face === stepping)]))
    if (tall !== undefined) heights.current.set(keyOf(now[step]), tall)

    drawn.current = { items: now, trip }
    if (out !== leaving) setLeaving(out)
    // Only what is drawn: a face that comes back is measured again.
    const shown = new Set([...now, ...out].map(keyOf))
    for (const key of heights.current.keys()) if (!shown.has(key)) heights.current.delete(key)
  })

  const measured = useCallback((key: string, height: number) => {
    heights.current.set(key, height)
    const rests = restsOf(nowRef.current, (spot) => heights.current.get(keyOf(spot)))
    if (rests) onMeasuredRef.current?.(rests)
  }, [])

  const gone = useCallback((key: string) => {
    setLeaving((prev) => prev.filter((spot) => keyOf(spot) !== key))
  }, [])

  return (
    <>
      {withLeaving(now, out).map((item) => {
        const at = now.indexOf(item)
        const was = before.find((spot) => spot.place === item.place)
        return (
          <Item
            key={item.view}
            id={keyOf(item)}
            gap={gap}
            leaving={at === -1}
            move={at === -1 ? 'still' : moves[at]}
            was={was && { node: was.node, height: heights.current.get(keyOf(was)) }}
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
  onMeasured: (id: string, height: number) => void
  onGone: (id: string) => void
  children: ReactNode
}

/** No height of its own: as tall as what is in it. */
const NATURAL = -1

interface Start {
  /** Height it starts with. */
  height: number
  /** What was here, fading away over the new face. */
  ghost: ReactNode
  hidden: boolean
}

/** Where a new view begins, decided once, when it is first drawn. */
function startOf({ move, was }: Pick<ItemProps, 'move' | 'was'>): Start | null {
  if (move === 'unfold') return { height: 0, ghost: null, hidden: true }
  if (move === 'turn' && was?.height !== undefined) return { height: was.height, ghost: was.node, hidden: false }
  return null
}

function Item({ id, gap, leaving, move, was, onMeasured, onGone, children }: ItemProps) {
  const still = useReducedMotion()
  const [start] = useState(() => (still ? null : startOf({ move, was })))
  const [moving, setMoving] = useState(start !== null)
  const natural = useRef<number | null>(null)

  const height = useSharedValue(start ? start.height : NATURAL)
  const seen = useSharedValue(start?.hidden ? 0 : 1)

  // Stepping down: in the new layout the view is a place lower at once. `way`
  // takes that back in the same picture, and `down` glides after it. Both only
  // ever grow, so there is no moment at which the two have to change together.
  // `way` is a margin and not a second transform: a screen reader cuts a view
  // off at the edges of the one around it, and would lose the card.
  const [spot, setSpot] = useState(id)
  const [way, setWay] = useState(0)
  const [under, setUnder] = useState<{ id: string; node: ReactNode } | null>(null)
  const down = useSharedValue(0)
  if (spot !== id) {
    setSpot(id)
    if (move === 'step' && !still && was?.height !== undefined) {
      setWay(way + was.height)
      setUnder({ id, node: was.node })
    }
  }
  useEffect(() => {
    if (way > 0) down.value = glide(way, MOVE.in)
  }, [way, down])
  const uncovered = useCallback((ghost: string) => setUnder((now) => (now?.id === ghost ? null : now)), [])

  const arrived = useCallback(() => setMoving(false), [])

  const glideTo = useCallback(
    (to: number) => {
      height.value = glide(to, MOVE.in, (finished) => {
        'worklet'
        if (!finished) return
        height.value = NATURAL
        scheduleOnRN(arrived)
      })
    },
    [height, arrived]
  )

  // Coming into view doesn't wait for a measurement.
  useEffect(() => {
    if (start?.hidden) seen.value = glide(1, MOVE.in)
  }, [start, seen])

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
      seen.value = glide(1, MOVE.in)
      if (natural.current !== null) glideTo(natural.current)
      return
    }
    setMoving(true)
    seen.value = glide(0, MOVE.out)
    // From where it is now: it may have been unfolding still.
    if (height.value === NATURAL && natural.current !== null) height.value = natural.current
    height.value = glide(0, MOVE.out, (finished) => {
      'worklet'
      if (finished) scheduleOnRN(onGone, id)
    })
  }, [leaving, height, seen, glideTo, onGone, id])

  const box = useAnimatedStyle(() => ({ height: height.value === NATURAL ? 'auto' : height.value }))
  const face = useAnimatedStyle(() => ({ opacity: seen.value, transform: [{ translateY: down.value }] }))

  return (
    // The view on its way down starts outside its place, so that one is not cut off.
    <Animated.View pointerEvents={leaving ? 'none' : 'auto'} style={[moving && !under && styles.cut, box]}>
      {under && (
        <Ghost key={under.id} id={under.id} fade={MOVE.in} style={[styles.under, { paddingBottom: gap }]} onGone={uncovered}>
          {under.node}
        </Ghost>
      )}
      <Animated.View pointerEvents="box-none" style={[{ marginTop: -way, paddingBottom: way }, face]}>
        <View pointerEvents="box-none" onLayout={handleLayout} style={{ paddingBottom: gap }}>
          {children}
        </View>
      </Animated.View>
      {moving && !leaving && start?.ghost != null && (
        <Ghost id={id} fade={MOVE.fade} style={[styles.over, { paddingBottom: gap }]}>
          {start.ghost}
        </Ghost>
      )}
    </Animated.View>
  )
}

interface GhostProps {
  id: string
  fade: WithTimingConfig
  style: StyleProp<ViewStyle>
  onGone?: (id: string) => void
  children: ReactNode
}

/** A face that was here before, on its way out. */
function Ghost({ id, fade, style, onGone, children }: GhostProps) {
  const left = useSharedValue(1)
  useEffect(() => {
    left.value = glide(0, fade, (finished) => {
      'worklet'
      if (finished && onGone) scheduleOnRN(onGone, id)
    })
  }, [left, fade, onGone, id])
  const fading = useAnimatedStyle(() => ({ opacity: left.value }))
  return (
    <Animated.View pointerEvents="none" style={[style, fading]}>
      {children}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // Cut off at its edge, as with 'hidden'; nothing scrolls. But a phone squeezes
  // what is in a 'hidden' box into the height it has: in one that is still
  // closed it says everything is 0 high, and a new item had nowhere to unfold
  // to and popped in at the end. What may scroll is measured at its own height.
  // A browser does that either way, so the preview on a computer never shows it.
  cut: { overflow: 'scroll' },
  under: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  over: { position: 'absolute', left: 0, right: 0, top: 0 },
})
