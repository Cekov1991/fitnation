import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { StyleSheet, View, useWindowDimensions } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { MOVE } from '../../constants/motion'
import { glide } from '../../lib/glide'
import { sideOf, type Side } from './sessionMoves'

/**
 * One exercise at a time, and the next one slides in from the side it lies on
 * while the one before slides out on the other. The page on its way out stays
 * mounted as it was, so it can also turn around when the user does.
 *
 * Drawing a page takes a phone 0.2 s, in which a tap would seem to do nothing.
 * With `ahead` the slide doesn't wait for it: the pages named there are drawn
 * once this one stands still, and one that isn't there yet comes in as its
 * `outline` and is drawn on the way. The ones that wait are left alone until they are opened:
 * what happens on the page in front, a logged set for example, doesn't draw
 * them again.
 */
interface PageSlideProps {
  /** Another page when this changes. */
  page: string
  /** The exercise's row in the session, and where it stands: they say which side it comes from. */
  rowId: number
  index: number
  children: ReactNode
  /** The pages that may well be next. Asked for when the phone has time. */
  ahead?: () => Page[]
  /** Changes when `ahead` would name other pages. */
  aheadKey?: string
  /** Something light in the place of a page that isn't drawn yet. */
  outline?: ReactNode
}

/** How long nothing moves before the next one is drawn ahead. */
const AHEAD_MS = 250

/**
 * How far into its slide a page that wasn't drawn ahead is drawn: putting it on
 * the screen holds the slide up for a moment, and near its end nobody sees that.
 */
const LATE_MS = 200

export interface Page {
  key: string
  rowId: number
  index: number
  /** Null while only its outline is there. */
  node: ReactNode
}

export function PageSlide({ page, rowId, index, children, ahead, aheadKey, outline }: PageSlideProps) {
  const still = useReducedMotion()
  const drawn = useRef<Page | null>(null)
  const [leaving, setLeaving] = useState<(Page & { to: Side }) | null>(null)
  const [waiting, setWaiting] = useState<Page[]>([])
  // The page that is drawn as it is now, and not as it was made ahead.
  const [full, setFull] = useState(page)

  const before = drawn.current
  const side = before && before.key !== page && !still ? sideOf(before, { rowId, index }) : 0
  // Only a slide has something to win; in its own place a page is simply there.
  const isFull = !ahead || full === page || (before?.key !== page && side === 0)
  const made = before?.key === page ? before : leaving?.key === page ? leaving : waiting.find((p) => p.key === page)
  const now: Page = { key: page, rowId, index, node: isFull ? children : (made?.node ?? null) }
  const out =
    before && side !== 0 ? { ...before, to: -side as Side } : leaving?.key === page ? null : leaving

  useLayoutEffect(() => {
    drawn.current = now
    if (out !== leaving) setLeaving(out)
    if (isFull && full !== page) setFull(page)
  })

  // The slide is on its way: now the page itself.
  const isMade = now.node !== null
  useEffect(() => {
    if (isFull) return
    const timer = setTimeout(() => {
      setFull(page)
      // Opened, it is no longer waiting: when it is left it goes, and comes back as new.
      setWaiting((prev) => prev.filter((p) => p.key !== page))
    }, isMade ? 0 : LATE_MS)
    return () => clearTimeout(timer)
  }, [isFull, isMade, page])

  // One after the other, the likeliest first, and only while nothing slides.
  // One that is there stays as it is; one that left the workout goes.
  const aheadRef = useRef(ahead)
  aheadRef.current = ahead
  const moving = leaving !== null || !isFull
  useEffect(() => {
    if (moving || aheadKey === undefined) return
    // Drawn in small pieces, so that a tap in the meantime goes first.
    const timer = setTimeout(() => {
      const wanted = aheadRef.current?.() ?? []
      const missing = wanted.find((p) => !waiting.some((w) => w.key === p.key))
      const kept = wanted.flatMap((p) => {
        const there = p === missing ? p : waiting.find((w) => w.key === p.key)
        return there ? [{ ...there, index: p.index }] : []
      })
      if (missing || kept.length !== waiting.length) startTransition(() => setWaiting(kept))
    }, AHEAD_MS)
    return () => clearTimeout(timer)
  }, [page, aheadKey, moving, waiting])

  const gone = useCallback((key: string) => {
    setLeaving((prev) => (prev?.key === key ? null : prev))
  }, [])

  // Always in the same order, whichever of the two is leaving: a view that changes places is taken out and put back.
  const beside = waiting.filter((p) => p.key !== page && p.key !== out?.key && p.rowId !== rowId)
  const pages = [...(out ? [out] : []), now, ...beside].sort((a, b) => a.index - b.index || a.rowId - b.rowId)

  return (
    <View style={styles.window}>
      {pages.map((p) => {
        const to = p === now ? 0 : p === out ? out.to : sideOf(now, p)
        return (
          <Layer key={p.key} id={p.key} from={p === now ? side : p === out ? 0 : to} to={to} onGone={gone} outline={outline}>
            {p.node}
          </Layer>
        )
      })}
    </View>
  )
}

interface LayerProps {
  id: string
  /** Where it starts when it's new, and where it belongs: in pages from the middle. */
  from: Side
  to: Side
  onGone: (id: string) => void
  outline: ReactNode
  children: ReactNode
}

function Layer({ id, from, to, onGone, outline, children }: LayerProps) {
  const { width } = useWindowDimensions()
  const at = useSharedValue<number>(from)
  const heading = useRef<Side>(from)

  useEffect(() => {
    const from = heading.current
    if (from === to) return
    heading.current = to
    // One that waits on the other side now: nobody sees it get there.
    if (from !== 0 && to !== 0) {
      at.value = to
      return
    }
    at.value = glide(to, MOVE.page, (finished) => {
      'worklet'
      if (finished && to !== 0) scheduleOnRN(onGone, id)
    })
  }, [to, at, onGone, id])

  // Drawn on the way: it fades in over its outline.
  const isDrawn = children !== null
  const [late] = useState(!isDrawn)
  const seen = useSharedValue(late ? 0 : 1)
  useEffect(() => {
    if (late && isDrawn) seen.value = glide(1, MOVE.fade)
  }, [late, isDrawn, seen])
  const fade = useAnimatedStyle(() => ({ opacity: seen.value }))

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * width }] }))

  return (
    <Animated.View
      pointerEvents={to === 0 ? 'auto' : 'none'}
      accessibilityElementsHidden={to !== 0}
      importantForAccessibility={to === 0 ? 'auto' : 'no-hide-descendants'}
      style={[StyleSheet.absoluteFill, slide]}
    >
      {late && outline}
      {isDrawn && <Animated.View style={[StyleSheet.absoluteFill, fade]}>{children}</Animated.View>}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  window: { flex: 1, overflow: 'hidden' },
})
