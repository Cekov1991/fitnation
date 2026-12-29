import { useEffect, type ReactNode } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg'
import { ChevronLeft } from 'lucide-react-native'
import { SCREEN, RADIUS } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'
import { BrandGradient } from './BrandGradient'
import { DarkScene } from './DarkScene'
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
    <DarkScene>
      <Room>
        <SafeAreaView edges={['top']} style={styles.fill}>
          {progress !== undefined && <TopBar progress={progress} onBack={onBack} />}
          {children}
        </SafeAreaView>
      </Room>
    </DarkScene>
  )
}

function Room({ children }: { children: ReactNode }) {
  const { colors } = useTheme()
  return (
    <View style={[styles.fill, { backgroundColor: colors.bgBase }]}>
      {/* Drawn on a 100 by 100 sheet stretched over the screen, so the glows keep their place on every phone. */}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
        <Defs>
          <Glow id="top" color={colors.primary} opacity={0.24} />
          <Glow id="bottom" color={colors.secondary} opacity={0.17} />
        </Defs>
        <Ellipse cx={12} cy={12} rx={90} ry={46} fill="url(#top)" />
        <Ellipse cx={100} cy={100} rx={80} ry={40} fill="url(#bottom)" />
      </Svg>
      {children}
    </View>
  )
}

function Glow({ id, color, opacity }: { id: string; color: string; opacity: number }) {
  return (
    <RadialGradient id={id} cx="50%" cy="50%" r="50%">
      <Stop offset={0} stopColor={color} stopOpacity={opacity} />
      <Stop offset={0.7} stopColor={color} stopOpacity={0} />
    </RadialGradient>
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
