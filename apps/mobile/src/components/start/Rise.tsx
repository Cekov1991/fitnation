import { useEffect, type ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import { EASE, MOTION } from './motion'

interface RiseProps {
  /** Milliseconds after it is mounted. */
  delay?: number
  duration?: number
  style?: StyleProp<ViewStyle>
  children: ReactNode
}

/** Fades in while it moves up into its place, once. */
export function Rise({ delay = 0, duration = MOTION.rise, style, children }: RiseProps) {
  const still = useReducedMotion()
  const shown = useSharedValue(still ? 1 : 0)
  useEffect(() => {
    shown.value = withDelay(delay, withTiming(1, { duration, easing: EASE }))
  }, [delay, duration, shown])
  const rise = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: (1 - shown.value) * MOTION.riseBy }],
  }))
  return <Animated.View style={[style, rise]}>{children}</Animated.View>
}
