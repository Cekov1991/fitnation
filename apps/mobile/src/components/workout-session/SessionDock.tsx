import { useState, type ReactNode } from 'react'
import { StyleSheet, type LayoutChangeEvent } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../../context/ThemeContext'
import { useInOut, useKept } from '../../hooks/useInOut'
import { PageFade } from '../ui/PageFade'
import { REST_PANEL } from './RestTimer'

/**
 * The bottom edge of the live session: the rest timer and the Finish button
 * slide up from it and down again, over the page. The page never moves for
 * them; it keeps `sessionDockHeight` free at its end instead, so its last
 * button can always be scrolled clear. Behind the keyboard, not on top of it.
 */
export const SESSION_DOCK = {
  /** The rest timer's panel, which goes down to the edge. */
  timer: REST_PANEL.content + REST_PANEL.air * 2,
  /** The Finish Workout button (`BUTTON.md`), and the air above and below it. */
  finish: 54,
  finishGap: 16,
  /** The page fades out just above it: a button cut in half there looks broken. */
  fade: 20,
} as const

/** How much of the page's bottom is not free: the dock with either of the two, or only the phone's own edge. */
export function sessionDockHeight({ timer, finish, inset }: { timer: boolean; finish: boolean; inset: number }): number {
  const panels =
    (timer ? SESSION_DOCK.timer : 0) +
    (finish ? SESSION_DOCK.finish + SESSION_DOCK.finishGap * 2 : 0)
  return inset + panels + (panels > 0 ? SESSION_DOCK.fade : 0)
}

interface SessionDockProps {
  resting: boolean
  /** The rest timer's panel, which draws its own surface down to the edge. */
  timer: ReactNode
  finishing: boolean
  /** The Finish Workout button. */
  finish: ReactNode
}

export function SessionDock({ resting, timer, finishing, finish }: SessionDockProps) {
  const { colors } = useTheme()
  const { bottom } = useSafeAreaInsets()
  const rest = usePanel(resting, timer)
  const done = usePanel(finishing, finish)

  // With both there the timer stands on the Finish button, and slides away behind it.
  const restSlide = useAnimatedStyle(() => ({
    transform: [
      { translateY: (1 - rest.at.value) * (rest.height.value || OFF) - done.at.value * (done.height.value - bottom) },
    ],
  }))
  const doneSlide = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - done.at.value) * (done.height.value || OFF) }],
  }))
  // Not over the timer's panel, which stands on the button.
  const doneFade = useAnimatedStyle(() => ({ opacity: resting ? 0 : 1 - rest.at.value }), [resting])

  return (
    <>
      {rest.there && (
        <Animated.View
          onLayout={rest.onLayout}
          pointerEvents={resting ? 'auto' : 'none'}
          style={[styles.panel, restSlide]}
        >
          {rest.shown}
        </Animated.View>
      )}
      {done.there && (
        <Animated.View
          onLayout={done.onLayout}
          pointerEvents={finishing ? 'auto' : 'none'}
          style={[styles.panel, styles.finish, { backgroundColor: colors.bgBase, paddingBottom: SESSION_DOCK.finishGap + bottom }, doneSlide]}
        >
          <Animated.View pointerEvents="none" style={[styles.fade, doneFade]}>
            <PageFade kind="footer" />
          </Animated.View>
          {done.shown}
        </Animated.View>
      )}
    </>
  )
}

/** Below the edge while a panel's height isn't known yet: more than any of them needs. */
const OFF = 400

function usePanel(open: boolean, node: ReactNode) {
  const [measured, setMeasured] = useState(false)
  const { there, at } = useInOut(open, measured)
  const height = useSharedValue(0)
  const shown = useKept(open, node)
  const onLayout = (e: LayoutChangeEvent) => {
    height.value = e.nativeEvent.layout.height
    setMeasured(true)
  }
  return { there, at, height, shown, onLayout }
}

const styles = StyleSheet.create({
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  finish: { paddingTop: SESSION_DOCK.finishGap },
  fade: { position: 'absolute', left: 0, right: 0, top: -SESSION_DOCK.fade, height: SESSION_DOCK.fade },
})
