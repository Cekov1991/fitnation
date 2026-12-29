import { useCallback, useEffect, useRef } from 'react'
import { withAlpha } from '@fit-nation/shared'
import { AppState, AppStateStatus, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, {
  createAnimatedComponent,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  runOnJS,
} from 'react-native-reanimated'
import { X } from 'lucide-react-native'
import { SCREEN } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Pill } from '../ui/Pill'
import { RoundButton } from '../ui/RoundButton'

interface RestTimerProps {
  seconds: number
  onComplete: () => void
  onSkip: () => void
  // ±15 s: called with the new remaining seconds so the OS-side alert
  // (lib/restTimerAlert) can be moved to match.
  onAdjust?: (remaining: number) => void
}

const AnimatedTextInput = createAnimatedComponent(TextInput)

function formatTime(s: number) {
  'worklet'
  const m = Math.floor(s / 60)
  const sec = s % 60
  if (m > 0) return `${m}:${String(sec).padStart(2, '0')}`
  return `${sec}s`
}

/** The rest between two sets, along the bottom edge: what is left of it, and more or less of it. */
export function RestTimer({ seconds, onComplete, onSkip, onAdjust }: RestTimerProps) {
  const { colors } = useTheme()
  const { bottom } = useSafeAreaInsets()
  const onAdjustRef = useRef(onAdjust)
  onAdjustRef.current = onAdjust

  // SharedValues — safe to write from both JS thread and UI-thread worklet
  const endTimeSV = useSharedValue(Date.now() + seconds * 1000)
  const remainingSV = useSharedValue(seconds)
  const totalSV = useSharedValue(seconds)
  // Incremented by the worklet to signal completion; picked up by useAnimatedReaction
  const completionCountSV = useSharedValue(0)

  // Reset when the `seconds` prop changes (new timer started)
  useEffect(() => {
    endTimeSV.value = Date.now() + seconds * 1000
    remainingSV.value = seconds
    totalSV.value = seconds
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds])

  // AppState: if the app was backgrounded and the timer expired, fire completion directly
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        const rem = Math.ceil((endTimeSV.value - Date.now()) / 1000)
        if (rem <= 0) {
          onComplete()
        } else {
          remainingSV.value = rem
        }
      }
    })
    return () => sub.remove()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // UI-thread frame callback — drives tick with no React setState
  useFrameCallback(() => {
    const rem = Math.ceil((endTimeSV.value - Date.now()) / 1000)
    if (rem <= 0) {
      if (remainingSV.value > 0) {
        remainingSV.value = 0
        completionCountSV.value += 1
      }
    } else {
      remainingSV.value = rem
    }
  })

  // Bridge from UI thread signal → JS onComplete callback.
  // useAnimatedReaction accepts deps and re-captures onComplete whenever it changes.
  useAnimatedReaction(
    () => completionCountSV.value,
    (val, prev) => {
      if (prev !== null && val > prev) {
        runOnJS(onComplete)()
      }
    },
    [onComplete]
  )

  // What is left of the rest, as a line along the top edge
  const left = useAnimatedStyle(() => ({
    transform: [{ scaleX: totalSV.value > 0 ? remainingSV.value / totalSV.value : 0 }],
  }))

  // Countdown text
  const countdownAnimatedProps = useAnimatedProps(
    () => ({ text: formatTime(remainingSV.value) } as any),
    []
  )

  // Takes the new end explicitly: a shared value written from the JS thread is
  // applied on the UI thread later, so reading it straight back here would
  // still return the previous end and leave the OS alert one tap behind.
  // Fractional seconds on purpose: rounding up would put the OS alert up to a
  // second after this clock, and the two must agree on when zero is.
  const notifyAdjust = useCallback((newEnd: number) => {
    onAdjustRef.current?.(Math.max(0, (newEnd - Date.now()) / 1000))
  }, [])

  const addTime = useCallback((extra: number) => {
    const newEnd = endTimeSV.value + extra * 1000
    endTimeSV.value = newEnd
    remainingSV.value = remainingSV.value + extra
    totalSV.value = totalSV.value + extra
    notifyAdjust(newEnd)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const subTime = useCallback((extra: number) => {
    const newEnd = endTimeSV.value - extra * 1000
    endTimeSV.value = newEnd
    remainingSV.value = Math.max(1, remainingSV.value - extra)
    notifyAdjust(newEnd)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <View style={[styles.panel, { backgroundColor: colors.bgElevated, paddingBottom: REST_PANEL.air + bottom }]}>
      <View style={[styles.track, { backgroundColor: withAlpha(colors.textPrimary, 0.08) }]}>
        <Animated.View style={[styles.left, { backgroundColor: colors.primary }, left]} />
      </View>
      <View style={styles.time}>
        <Text maxFontSizeMultiplier={1} style={[styles.label, { color: colors.textSecondary }]}>Rest timer</Text>
        <AnimatedTextInput
          animatedProps={countdownAnimatedProps}
          editable={false}
          underlineColorAndroid="transparent"
          defaultValue={formatTime(seconds)}
          maxFontSizeMultiplier={1}
          style={[styles.countdown, { color: colors.textPrimary }]}
        />
      </View>
      <Pill small label="-15s" spoken="15 seconds less" onPress={() => subTime(15)} style={styles.step} />
      <Pill small label="+15s" spoken="15 seconds more" onPress={() => addTime(15)} style={styles.step} />
      <RoundButton icon={X} label="Skip rest" onPress={onSkip} />
    </View>
  )
}

/** The panel along the bottom edge: its line of words and buttons, and the air above and below it. */
export const REST_PANEL = { content: 58, air: 14 } as const

const styles = StyleSheet.create({
  panel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SCREEN.paddingX,
    paddingTop: REST_PANEL.air,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    overflow: 'hidden',
  },
  track: { position: 'absolute', top: 0, left: 0, right: 0, height: 4 },
  left: { height: '100%', transformOrigin: 'left' },
  time: { flex: 1, minWidth: 0, height: REST_PANEL.content },
  label: TYPE.label,
  countdown: { height: 38, padding: 0, margin: 0, fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'], includeFontPadding: false },
  step: { minHeight: 46 },
})
