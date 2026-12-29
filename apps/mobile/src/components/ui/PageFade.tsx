import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { withAlpha } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'

/** How much of the page's black lies over the thing, from its top (0) to its bottom (1). */
const FADES = {
  /** What scrolls away under a button that stands at the bottom. */
  footer: [[0, 0], [1, 1]],
  /** A photo that ends in the page. */
  photo: [[0, 0], [0.34, 0], [0.97, 1]],
  /** The same photo darkened at its top, where words stand on it. */
  photoTop: [[0, 0.94], [0.17, 0.78], [0.5, 0]],
  /** A photo or video at the top of a page that stands still: more of it stays clear. */
  hero: [[0, 0], [0.48, 0], [1, 1]],
  /** A photo with only a round button on it. */
  photoTopLight: [[0, 0.6], [0.34, 0]],
} as const

/**
 * Something fading into the page. The only gradient in the app: buttons, cards
 * and words are solid (`ui-standards.test.ts` checks it).
 */
export function PageFade({ kind, style }: { kind: keyof typeof FADES; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme()
  const steps = FADES[kind]
  return (
    <LinearGradient
      pointerEvents="none"
      colors={steps.map(([, alpha]) => withAlpha(colors.bgBase, alpha)) as [string, string, ...string[]]}
      locations={steps.map(([at]) => at) as [number, number, ...number[]]}
      style={[StyleSheet.absoluteFill, style]}
    />
  )
}
