import { useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { MOVE } from '../../constants/motion'
import { useTheme } from '../../context/ThemeContext'

/** Nobody is told to wait for something that is there a moment later. */
const SLOW_MS = 1500

/** In the place of sets that aren't there yet: nothing, and a small spinner when it takes long. */
export function SlowSign() {
  const { colors } = useTheme()
  const [isSlow, setIsSlow] = useState(false)
  useEffect(() => {
    const slow = setTimeout(() => setIsSlow(true), SLOW_MS)
    return () => clearTimeout(slow)
  }, [])
  if (!isSlow) return null
  return (
    <Animated.View entering={FadeIn.duration(MOVE.fade.duration)} style={styles.slow}>
      <ActivityIndicator color={colors.textSecondary} />
    </Animated.View>
  )
}

const styles = StyleSheet.create({ slow: { paddingTop: 96, alignItems: 'center' } })
