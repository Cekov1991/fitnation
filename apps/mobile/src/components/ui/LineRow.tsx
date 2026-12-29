import type { ReactNode } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { ChevronRight } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

interface LineRowProps {
  title: ReactNode
  /** The quiet line under it. */
  detail?: ReactNode
  /** Before the words: an icon. */
  left?: ReactNode
  /** Across from them: a value in words, or anything else. A row that goes somewhere has an arrow there by itself. */
  right?: ReactNode
  onPress?: () => void
  /** The last of a list needs no line. */
  last?: boolean
}

/** A row without a picture, with a hairline under it: what was done, a program, a number and its name. */
export function LineRow({ title, detail, left, right, onPress, last }: LineRowProps) {
  const { colors } = useTheme()
  const row = [styles.row, !last && { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }]
  const content = (
    <>
      {left}
      <View style={styles.words}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        {detail != null && detail !== '' && <Text style={[styles.detail, { color: colors.textSecondary }]}>{detail}</Text>}
      </View>
      {typeof right === 'string' ? <Text style={[styles.value, { color: colors.textPrimary }]}>{right}</Text> : right}
      {onPress && right === undefined && <ChevronRight size={20} color={colors.textMuted} />}
    </>
  )
  return onPress ? (
    <TouchableOpacity activeOpacity={0.7} accessibilityRole="button" onPress={onPress} style={row}>
      {content}
    </TouchableOpacity>
  ) : (
    <View style={row}>{content}</View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  title: TYPE.name,
  detail: TYPE.second,
  value: { ...TYPE.name, fontVariant: ['tabular-nums'], textAlign: 'right', flexShrink: 0, maxWidth: '50%' },
})
