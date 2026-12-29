import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { usePillContentColor } from '../ui/Pill'

interface PlanChoiceProps {
  caption: string
  price: string
  /** The full price, struck through beside a discounted `price`. */
  standardPrice?: string
  period?: string
  /** A second line, e.g. the yearly plan's monthly equivalent. */
  note?: string
  /** What choosing it saves, e.g. "Save 33%" (yearlyBadge). */
  badge?: string
  selected: boolean
  onPress: () => void
}

/** A plan to choose: like every other choice it is a wide pill, and the chosen one is solid. */
export function PlanChoice({ caption, price, standardPrice, period, note, badge, selected, onPress }: PlanChoiceProps) {
  const { colors } = useTheme()
  const content = usePillContentColor(selected)
  const quiet = selected ? content : colors.textSecondary
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={[`${caption}, ${price}${period ? ` ${period}` : ''}`, standardPrice && `was ${standardPrice}`, note, badge].filter(Boolean).join(', ')}
      style={[
        styles.plan,
        selected ? { backgroundColor: colors.primary, borderColor: colors.primary } : { backgroundColor: colors.bgSurface, borderColor: colors.border },
      ]}
    >
      <View style={styles.words}>
        <Text style={[styles.name, { color: content }]}>{caption}</Text>
        {(!!badge || !!note) && (
          <Text style={[styles.small, { color: quiet }]}>
            {!!badge && <Text style={[styles.badge, { color: selected ? content : colors.done }]}>{badge}</Text>}
            {!!badge && !!note && ' · '}
            {note}
          </Text>
        )}
      </View>
      <View style={styles.right}>
        <Text style={[styles.price, { color: content }]}>{price}</Text>
        <Text style={[styles.small, { color: quiet }]}>
          {!!standardPrice && <Text style={styles.was}>{standardPrice}</Text>}
          {!!standardPrice && !!period && ' '}
          {period}
        </Text>
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, paddingVertical: 12, paddingHorizontal: 22, borderRadius: 36, borderWidth: 1 },
  words: { flex: 1, minWidth: 0 },
  name: TYPE.name,
  right: { alignItems: 'flex-end' },
  price: { ...TYPE.mid, fontVariant: ['tabular-nums'] },
  small: TYPE.second,
  badge: { fontWeight: '700' },
  was: { textDecorationLine: 'line-through' },
})
