import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { ChevronLeft, X } from 'lucide-react-native'
import { useTheme } from '../../context/ThemeContext'
import { SCREEN } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { Big } from './Big'
import { ROUND_BUTTON, RoundButton } from './RoundButton'

/**
 * The top of a screen: the round back button, and under it the one big line.
 *
 * - <ScreenHeader>  both together, for a screen that does not scroll, and for
 *                   loading and error branches.
 * - <ScreenBar>     the line with the back button, which stays while the rest scrolls,
 * - <PageTitle>     and the words, first thing in what scrolls. Also the title
 *                   of the five tabs, which have no way back.
 *
 * Renders inside the screen's padded content, so it carries no horizontal
 * padding of its own. `ui-standards.test.ts` fails on a back arrow outside
 * this file.
 */
export const HEADER = { gap: 12, paddingTop: 12, paddingBottom: 16 } as const

interface PageTitleProps {
  /** Words, or words with a <Key> in them. */
  title: ReactNode
  subtitle?: ReactNode
  /** Beside the title: an edit button, an X. */
  right?: ReactNode
  /** Long workout names get two lines. */
  titleLines?: number
}

export interface ScreenHeaderProps extends PageTitleProps {
  /** Omit for a screen with no back navigation. */
  onBack?: () => void
  /** The page came up from the bottom: an X instead of the arrow. */
  closes?: boolean
}

interface ScreenBarProps {
  onBack: () => void
  /** The page came up from the bottom, over the one before: an X instead of the arrow. */
  closes?: boolean
  right?: ReactNode
}

export function ScreenBar({ onBack, closes, right }: ScreenBarProps) {
  return (
    <View style={styles.bar}>
      <RoundButton icon={closes ? X : ChevronLeft} iconSize={ROUND_BUTTON.back} label={closes ? 'Close' : 'Back'} onPress={onBack} />
      {right}
    </View>
  )
}

export function PageTitle({ title, subtitle, right, titleLines = 2 }: PageTitleProps) {
  const { colors } = useTheme()
  return (
    <View style={styles.title}>
      <View style={styles.text}>
        <Big numberOfLines={titleLines}>{title}</Big>
        {!!subtitle && <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  )
}

/** With a way back, `right` stands across from it; without one, beside the title. */
export function ScreenHeader({ onBack, closes, right, ...title }: ScreenHeaderProps) {
  if (!onBack) return <PageTitle {...title} right={right} />
  return (
    <View>
      <ScreenBar closes={closes} onBack={onBack} right={right} />
      <PageTitle {...title} />
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: HEADER.gap, minHeight: ROUND_BUTTON.size, marginTop: SCREEN.paddingTop - 4 },
  title: { flexDirection: 'row', alignItems: 'center', gap: HEADER.gap, paddingTop: HEADER.paddingTop, paddingBottom: HEADER.paddingBottom },
  text: { flex: 1, minWidth: 0 },
  subtitle: { ...TYPE.body, marginTop: 4 },
})
