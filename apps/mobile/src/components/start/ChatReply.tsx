import { useLayoutEffect, useRef } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { useTheme } from '../../context/ThemeContext'
import { PILL, usePillContentColor } from '../ui/Pill'
import type { Spot } from './AnswerPill'
import { EASE, MOTION } from './motion'

/** What the person just said, at the top right. It glides there from the answer they tapped. */
export function ChatReply({ text, from }: { text: string; from: Spot | null }) {
  const { colors } = useTheme()
  const content = usePillContentColor(true)
  const ref = useRef<View>(null)
  const still = useReducedMotion()
  const shown = useSharedValue(still ? 1 : 0)
  const x = useSharedValue(0)
  const y = useSharedValue(still || from ? 0 : MOTION.riseBy)

  // Before the first frame, so it is never seen at the top and then jumping back.
  useLayoutEffect(() => {
    if (still) return
    const glide = { duration: MOTION.glide, easing: EASE }
    if (!from || !ref.current) {
      shown.value = withTiming(1, glide)
      y.value = withTiming(0, glide)
      return
    }
    ref.current.measureInWindow((left, top, width) => {
      x.value = from.right - (left + width)
      y.value = from.top - top
      shown.value = 1
      x.value = withTiming(0, glide)
      y.value = withTiming(0, glide)
    })
    // Once: a reply is mounted with its question and never moves again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const glideStyle = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateX: x.value }, { translateY: y.value }],
  }))

  return (
    <Animated.View style={[styles.place, glideStyle]}>
      <View ref={ref} collapsable={false}>
        <View style={[styles.bubble, { backgroundColor: colors.primary }]}>
          <Text style={[styles.text, { color: content }]}>{text}</Text>
        </View>
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // On top: it passes over the question on its way up.
  place: { alignSelf: 'flex-end', maxWidth: '86%', marginBottom: 18, zIndex: 1 },
  bubble: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 22, borderBottomRightRadius: 6 },
  text: { fontSize: PILL.fontSize, lineHeight: 24, fontWeight: '700' },
})
