import type { ReactNode } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { ChevronRight } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { Cover } from '../ui/Cover'
import { DotsButton } from '../ui/DotsButton'

interface PlanHeadProps {
  name: string
  description?: string | null
  /** "Week 2 of 8 · 24 workouts" */
  meta?: string
  cover?: string | null
  /** The way to the plan's own page. */
  onPress?: () => void
  onMenu?: () => void
  /** Under the words: how far someone is, the plan's workouts, a button. */
  children?: ReactNode
}

/** One plan or program on a page with several: its picture, its name and what it is. */
export function PlanHead({ name, description, meta, cover, onPress, onMenu, children }: PlanHeadProps) {
  const { colors } = useTheme()
  const words = (
    <View style={styles.words}>
      <Text style={[styles.name, { color: colors.textPrimary }]}>{name}</Text>
      {!!meta && <Text style={[styles.meta, { color: colors.textSecondary }]}>{meta}</Text>}
      {!!description && <Text style={[styles.meta, { color: colors.textSecondary }]}>{description}</Text>}
    </View>
  )
  return (
    <View style={styles.plan}>
      <Cover uri={cover} />
      <View style={styles.top}>
        {onPress ? (
          <TouchableOpacity onPress={onPress} activeOpacity={0.7} accessibilityRole="button" style={styles.open}>
            {words}
            <ChevronRight size={20} color={colors.textMuted} />
          </TouchableOpacity>
        ) : (
          words
        )}
        {onMenu && <DotsButton label={`${name}, options`} onPress={onMenu} />}
      </View>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  plan: { marginBottom: 28 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  words: { flex: 1, minWidth: 0 },
  name: TYPE.mid,
  meta: { ...TYPE.second, marginTop: 2 },
})
