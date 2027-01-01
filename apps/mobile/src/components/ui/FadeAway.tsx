import { useEffect, useRef, type ReactNode } from 'react'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { MOVE } from '../../constants/motion'
import { glide } from '../../lib/glide'

interface FadeAwayProps {
  shown: boolean
  children: ReactNode
}

/**
 * Something in a row that isn't offered any more: it fades and keeps its room,
 * so nothing around it moves. Where it was never offered, it takes none.
 */
export function FadeAway({ shown, children }: FadeAwayProps) {
  const wasShown = useRef(shown)
  if (shown) wasShown.current = true
  const seen = useSharedValue(shown ? 1 : 0)
  useEffect(() => {
    seen.value = glide(shown ? 1 : 0, MOVE.fade)
  }, [shown, seen])
  const fading = useAnimatedStyle(() => ({ opacity: seen.value }))
  if (!wasShown.current) return null
  return (
    <Animated.View
      pointerEvents={shown ? 'auto' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={fading}
    >
      {children}
    </Animated.View>
  )
}
