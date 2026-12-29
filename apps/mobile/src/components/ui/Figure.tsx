import type { ReactNode } from 'react'
import { StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native'
import { SHORT_PHONE, TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

interface FigureProps {
  value: string
  /** Small, after it: "min", "%". */
  unit?: string
  label: string
  /** `big`: one of a few on the page. `small`: one of three or more in a line. `huge`: the one the page is about. */
  size?: 'huge' | 'big' | 'small'
  color?: string
  /** After the label: what changed. */
  children?: ReactNode
  style?: StyleProp<ViewStyle>
}

/** A number that speaks for itself, with a quiet word under it instead of a box around it. */
export function Figure({ value, unit, label, size = 'big', color, children, style }: FigureProps) {
  const { colors } = useTheme()
  const { height } = useWindowDimensions()
  const type = size === 'huge' ? styles.huge : size === 'small' ? styles.small : height < SHORT_PHONE ? styles.short : styles.big
  return (
    <View accessible style={style}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[type, { color: color ?? colors.textPrimary }]}>
        {value}
        {!!unit && <Text style={[styles.unit, { color: colors.textSecondary }]}>{` ${unit}`}</Text>}
      </Text>
      <Text style={size === 'huge' ? [styles.title, { color: colors.textPrimary }] : [styles.label, { color: colors.textSecondary }]}>{label}</Text>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  huge: TYPE.huge,
  big: TYPE.figure,
  short: TYPE.figureShort,
  small: TYPE.figureSmall,
  unit: { fontSize: 16, fontWeight: '600' },
  label: { ...TYPE.label, marginTop: 2 },
  title: TYPE.mid,
})
