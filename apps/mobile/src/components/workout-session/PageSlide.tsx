import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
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
 */
interface PageSlideProps {
  /** Another page when this changes. */
  page: string
  /** The exercise's row in the session, and where it stands: they say which side it comes from. */
  rowId: number
  index: number
  children: ReactNode
}

interface Page {
  key: string
  rowId: number
  index: number
  node: ReactNode
}

export function PageSlide({ page, rowId, index, children }: PageSlideProps) {
  const still = useReducedMotion()
  const now: Page = { key: page, rowId, index, node: children }
  const drawn = useRef<Page | null>(null)
  const [leaving, setLeaving] = useState<(Page & { to: Side }) | null>(null)

  const before = drawn.current
  const side = before && before.key !== page && !still ? sideOf(before, now) : 0
  const out =
    before && side !== 0 ? { ...before, to: -side as Side } : leaving?.key === page ? null : leaving

  useLayoutEffect(() => {
    drawn.current = now
    if (out !== leaving) setLeaving(out)
  })

  const gone = useCallback((key: string) => {
    setLeaving((prev) => (prev?.key === key ? null : prev))
  }, [])

  // Always in the same order, whichever of the two is leaving: a view that changes places is taken out and put back.
  const pages = (out ? [out, now] : [now]).sort((a, b) => a.index - b.index || a.rowId - b.rowId)

  return (
    <View style={styles.window}>
      {pages.map((p) => (
        <Layer key={p.key} id={p.key} from={p === now ? side : 0} to={p === now ? 0 : out!.to} onGone={gone}>
          {p.node}
        </Layer>
      ))}
    </View>
  )
}

interface LayerProps {
  id: string
  /** Where it starts when it's new, and where it belongs: in pages from the middle. */
  from: Side
  to: Side
  onGone: (id: string) => void
  children: ReactNode
}

function Layer({ id, from, to, onGone, children }: LayerProps) {
  const { width } = useWindowDimensions()
  const at = useSharedValue<number>(from)
  const heading = useRef<Side>(from)

  useEffect(() => {
    if (heading.current === to) return
    heading.current = to
    at.value = glide(to, MOVE.page, (finished) => {
      'worklet'
      if (finished && to !== 0) scheduleOnRN(onGone, id)
    })
  }, [to, at, onGone, id])

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * width }] }))

  return (
    <Animated.View pointerEvents={to === 0 ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, slide]}>
      {children}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  window: { flex: 1, overflow: 'hidden' },
})
