import { StyleSheet, Text, useWindowDimensions } from 'react-native'
import { useTheme } from '../../context/ThemeContext'
import { START } from './tokens'

/** One big sentence. Its *key words*, between stars, are in the brand colour and stay on one line. */
export function Say({ children }: { children: string }) {
  const { colors } = useTheme()
  const { height } = useWindowDimensions()
  return (
    <Text style={[styles.say, height < START.shortPhone && START.sayShort, { color: colors.textPrimary }]}>
      {children.split('*').map((part, i) => (i % 2 ? <Text key={i} style={{ color: colors.primary }}>{part.replaceAll(' ', '\u00a0')}</Text> : part))}
    </Text>
  )
}

const styles = StyleSheet.create({
  say: { ...START.say, fontWeight: '800' },
})
