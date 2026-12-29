import { StyleSheet } from 'react-native'
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg'
import { useTheme } from '../../context/ThemeContext'

/**
 * A breath of the brand's two colours in the corners of a quiet page. Never
 * during a workout, where numbers are read fast. Under a photo at the top only
 * the lower one: the photo ends in plain black, and a glow there drew a line.
 */
export function PageGlow({ underPhoto = false }: { underPhoto?: boolean }) {
  const { colors } = useTheme()
  return (
    // Drawn on a 100 by 100 sheet stretched over the page, so the glows keep their place on every phone.
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
      <Defs>
        <Glow id="top" color={colors.primary} opacity={0.24} />
        <Glow id="bottom" color={colors.secondary} opacity={0.17} />
      </Defs>
      {!underPhoto && <Ellipse cx={12} cy={12} rx={90} ry={46} fill="url(#top)" />}
      <Ellipse cx={100} cy={100} rx={80} ry={40} fill="url(#bottom)" />
    </Svg>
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
