import { useEffect } from 'react'
import { StyleSheet, Text, TouchableOpacity, View, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { MOVE } from '../../constants/motion'
import { useTheme } from '../../context/ThemeContext'
import { glide } from '../../lib/glide'

/** The two or three faces of one page, as words: the chosen one is white with a short line under it. */
export const WORD_TABS = { gap: 24, minHeight: 44, fontSize: 16, line: 3 } as const

interface WordTabsProps<T extends string> {
  tabs: ReadonlyArray<{ id: T; label: string }>
  active: T
  onChange: (id: T) => void
  /** Margins only. */
  style?: StyleProp<ViewStyle>
}

export function WordTabs<T extends string>({ tabs, active, onChange, style }: WordTabsProps<T>) {
  return (
    <View accessibilityRole="tablist" style={[styles.row, style]}>
      {tabs.map(({ id, label }) => (
        <WordTab key={id} label={label} selected={id === active} onPress={() => onChange(id)} />
      ))}
    </View>
  )
}

function WordTab({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme()
  const drawn = useSharedValue(selected ? 1 : 0)
  useEffect(() => {
    drawn.value = glide(selected ? 1 : 0, selected ? MOVE.in : MOVE.out)
  }, [selected, drawn])
  // It is drawn from the left, like a pen would.
  const line = useAnimatedStyle(() => ({ transform: [{ scaleX: drawn.value }] }))

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      style={styles.tab}
    >
      <Text style={[styles.label, { color: selected ? colors.textPrimary : colors.textSecondary }]}>{label}</Text>
      <Animated.View style={[styles.line, { backgroundColor: colors.primary }, line]} />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: WORD_TABS.gap },
  tab: { minHeight: WORD_TABS.minHeight, justifyContent: 'center' },
  label: { fontSize: WORD_TABS.fontSize, fontWeight: '600' },
  line: { position: 'absolute', left: 0, right: 0, bottom: 5, height: WORD_TABS.line, borderRadius: 2, transformOrigin: 'left' },
})
