import { useEffect, useState, type ReactNode } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { MOVE } from '../../constants/motion'
import { usePageArrived } from '../../hooks/usePageArrived'
import { glide } from '../../lib/glide'

/** From its first layout, what comes needs this long until its photos are drawn too. */
const PHOTOS_MS = 300

interface OnceArrivedProps {
  /** Also wait for this: what the page shows is still loading. */
  ready?: boolean
  /** What stands there until then: light things only. */
  waiting?: ReactNode
  /** What waits looks just like what comes, only lighter: no fade, one takes the other's place unseen. */
  alike?: boolean
  style?: StyleProp<ViewStyle>
  children: ReactNode
}

/**
 * The heavy part of a page that slides in: a long list, a chart. Drawing it
 * first makes the page start late and then jump most of its way, so it comes
 * once the page stands still, and one fades into the other.
 */
export function OnceArrived({ ready = true, waiting, alike = false, style, children }: OnceArrivedProps) {
  const arrived = usePageArrived()
  const here = arrived && ready
  const [drawn, setDrawn] = useState(false)
  const [changed, setChanged] = useState(false)
  const shown = useSharedValue(alike ? 1 : 0)

  useEffect(() => {
    if (!drawn) return
    if (alike) {
      const photos = setTimeout(() => setChanged(true), PHOTOS_MS)
      return () => clearTimeout(photos)
    }
    shown.value = glide(1, MOVE.fade, (finished) => {
      'worklet'
      if (finished) scheduleOnRN(setChanged, true)
    })
  }, [alike, drawn, shown])

  const comes = useAnimatedStyle(() => ({ opacity: shown.value }))
  const goes = useAnimatedStyle(() => ({ opacity: alike ? 1 : 1 - shown.value }))

  return (
    <View style={style}>
      {!!waiting && !changed && (
        <Animated.View pointerEvents="none" style={[here ? StyleSheet.absoluteFill : style, alike && styles.onTop, goes]}>
          {waiting}
        </Animated.View>
      )}
      {here && (
        <Animated.View style={[style, comes]} onLayout={drawn ? undefined : () => setDrawn(true)}>
          {children}
        </Animated.View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  // Until what comes is drawn: its photos are empty for a moment
  onTop: { zIndex: 1 },
})
