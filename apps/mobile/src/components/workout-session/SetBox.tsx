import type { ReactNode } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import type { LucideIcon } from 'lucide-react-native'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'

/** The set that is open, to log or to change: the one thing on the page that stands on a surface. */
export const SET_BOX = { radius: 20, padding: 14, margin: 6 } as const

interface SetBoxProps {
  title: string
  /** A quiet word on the right: "Last 40 kg × 10". */
  note?: string | null
  /** The round dots after it. */
  actions?: ReactNode
  children: ReactNode
}

export function SetBox({ title, note, actions, children }: SetBoxProps) {
  const { colors } = useTheme()
  return (
    // The room around it is inside, so that it glides over the page as one piece.
    <View style={styles.around}>
      <View style={[styles.box, { backgroundColor: colors.bgSurface }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          <Text numberOfLines={1} style={[styles.note, { color: colors.textSecondary }]}>
            {note}
          </Text>
          {actions}
        </View>
        {children}
      </View>
    </View>
  )
}

interface SetDotProps {
  icon: LucideIcon
  label: string
  /** Something in there still wants an answer. */
  attention?: boolean
  onPress: () => void
}

/** A small icon in the box's corner, with a finger's room around it. */
export function SetDot({ icon: Icon, label, attention, onPress }: SetDotProps) {
  const { colors } = useTheme()
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={label} style={styles.dot}>
      <Icon size={20} color={colors.textSecondary} />
      {attention && <View style={[styles.attention, { backgroundColor: colors.warning }]} />}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  around: { paddingVertical: SET_BOX.margin },
  box: { borderRadius: SET_BOX.radius, paddingHorizontal: SET_BOX.padding, paddingTop: 4, paddingBottom: SET_BOX.padding },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 44, marginRight: -10 },
  title: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  note: { ...TYPE.second, flex: 1, textAlign: 'right', paddingLeft: 12, paddingRight: 10 },
  dot: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  attention: { position: 'absolute', top: 8, right: 8, width: 10, height: 10, borderRadius: 5 },
})
