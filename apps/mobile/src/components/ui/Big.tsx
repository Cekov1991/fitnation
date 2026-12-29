import { StyleSheet, Text, useWindowDimensions, type TextProps } from 'react-native'
import { SHORT_PHONE, TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

/** The one big line of a page, a size smaller on a short phone. */
export function Big({ style, children, ...props }: TextProps) {
  const { colors } = useTheme()
  const { height } = useWindowDimensions()
  return (
    <Text
      accessibilityRole="header"
      {...props}
      style={[styles.big, height < SHORT_PHONE && styles.short, { color: colors.textPrimary }, style]}
    >
      {children}
    </Text>
  )
}

/** The key word of a big line, in the brand's colour. Its words stay on one line. */
export function Key({ children }: { children: string }) {
  const { colors } = useTheme()
  return <Text style={{ color: colors.primary }}>{children.replaceAll(' ', '\u00a0')}</Text>
}

const styles = StyleSheet.create({ big: TYPE.big, short: TYPE.bigShort })
