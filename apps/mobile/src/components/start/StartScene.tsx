import { useEffect, type ReactNode } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { ChevronLeft } from 'lucide-react-native'
import { SCREEN, RADIUS } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'
import { Page } from '../ui/Page'
import { BrandGradient } from './BrandGradient'
import { EASE, MOTION } from './motion'
import { START } from './tokens'

interface StartSceneProps {
  /** How far along the start is, 0 to 1. Without it there is no bar on top. */
  progress?: number
  /** Without it the arrow is not there, its place is. */
  onBack?: () => void
  children: ReactNode
}

/** The room the start happens in: dark, with a breath of the brand's colours in two corners. */
export function StartScene({ progress, onBack, children }: StartSceneProps) {
  return (
    <Page>
      {progress !== undefined && <TopBar progress={progress} onBack={onBack} />}
      {children}
    </Page>
  )
}

function TopBar({ progress, onBack }: { progress: number; onBack?: () => void }) {
  const { colors } = useTheme()
  const still = useReducedMotion()
  const done = useSharedValue(progress)
  useEffect(() => {
    done.value = still ? progress : withTiming(progress, { duration: MOTION.progress, easing: EASE })
  }, [progress, still, done])
  const fill = useAnimatedStyle(() => ({ width: `${done.value * 100}%` }))

  return (
    <View style={styles.bar}>
      <TouchableOpacity
        onPress={onBack}
        disabled={!onBack}
        accessibilityRole="button"
        accessibilityLabel="Back"
        accessibilityElementsHidden={!onBack}
        importantForAccessibility={onBack ? 'auto' : 'no-hide-descendants'}
        style={[styles.back, !onBack && styles.gone]}
      >
        <ChevronLeft size={24} color={colors.textPrimary} strokeWidth={2.5} />
      </TouchableOpacity>
      <View style={[styles.track, { backgroundColor: colors.border }]}>
        <Animated.View style={[styles.fill, fill]}>
          <BrandGradient style={styles.fill} />
        </Animated.View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4, height: START.topBar, marginTop: 4, paddingRight: SCREEN.paddingX },
  back: { width: START.topBar, height: START.topBar, alignItems: 'center', justifyContent: 'center' },
  gone: { opacity: 0 },
  track: { flex: 1, height: START.track, borderRadius: RADIUS.pill, overflow: 'hidden' },
})
