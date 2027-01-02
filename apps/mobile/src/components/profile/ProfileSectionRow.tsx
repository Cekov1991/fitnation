import { Text } from 'react-native'
import type { LucideIcon } from 'lucide-react-native'
import { useTheme } from '../../context/ThemeContext'
import { LineRow } from '../ui/LineRow'

interface ProfileSectionRowProps {
  icon: LucideIcon
  title: string
  /** Current values, e.g. "30 · 180 cm · 80 kg", or a sentence on what the row does. */
  summary?: string
  onPress: () => void
  /** The last of a list, or a row on its own, needs no line under it. */
  last?: boolean
  /** `danger`: in the error colour — the row that deletes the account, or something that still needs doing. */
  tone?: 'default' | 'danger'
  /** Pass false for a row that acts in place instead of opening a page (Log out). */
  chevron?: boolean
}

/** One row of a settings list (the Profile tab, the Account page): a `LineRow` with an icon before its words. */
export function ProfileSectionRow({ icon: Icon, title, summary, onPress, last, tone = 'default', chevron = true }: ProfileSectionRowProps) {
  const { colors } = useTheme()
  const danger = tone === 'danger'
  return (
    <LineRow
      left={<Icon size={22} color={danger ? colors.error : colors.textSecondary} />}
      title={danger ? <Text style={{ color: colors.error }}>{title}</Text> : title}
      detail={summary}
      right={chevron ? undefined : null}
      last={last}
      onPress={onPress}
    />
  )
}
