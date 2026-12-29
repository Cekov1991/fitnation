import { useEffect } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { MOVE } from '../../constants/motion'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { glide } from '../../lib/glide'

interface ToggleProps {
  label: string
  detail?: string
  value: boolean
  onChange: (value: boolean) => void
  disabled?: boolean
}

/** On or off, with what it means beside it. The whole line can be tapped. */
export function Toggle({ label, detail, value, onChange, disabled }: ToggleProps) {
  const { colors } = useTheme()
  const at = useSharedValue(value ? 1 : 0)
  useEffect(() => {
    at.value = glide(value ? 1 : 0, MOVE.fade)
  }, [value, at])
  const { bgElevated, primary } = colors
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(at.value, [0, 1], [bgElevated, primary]) }))
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * SWITCH.travel }] }))

  return (
    <Pressable
      onPress={() => onChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled: !!disabled }}
      accessibilityLabel={label}
      accessibilityHint={detail}
      style={[styles.line, disabled && styles.disabled]}
    >
      <View style={styles.words}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
        {!!detail && <Text style={[styles.detail, { color: colors.textSecondary }]}>{detail}</Text>}
      </View>
      <Animated.View style={[styles.track, { borderColor: colors.border }, track]}>
        <Animated.View style={[styles.knob, { backgroundColor: colors.textPrimary }, knob]} />
      </Animated.View>
    </Pressable>
  )
}

const SWITCH = { width: 52, height: 32, knob: 24, travel: 20 } as const

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 52 },
  disabled: { opacity: 0.6 },
  words: { flex: 1, minWidth: 0 },
  label: TYPE.name,
  detail: { ...TYPE.second, marginTop: 2 },
  track: { width: SWITCH.width, height: SWITCH.height, borderRadius: SWITCH.height / 2, borderWidth: 1, justifyContent: 'center' },
  knob: { width: SWITCH.knob, height: SWITCH.knob, borderRadius: SWITCH.knob / 2, marginLeft: 3 },
})
