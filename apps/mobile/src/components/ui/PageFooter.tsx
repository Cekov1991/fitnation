import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { SCREEN, STACK_GAP } from '../../constants/layout'

interface PageFooterProps {
  /** In one of the five tabs, whose bar already keeps the phone's edge free. */
  inTabs?: boolean
  children: ReactNode
}

/** The page's main button, always on the screen: it stands under what scrolls, not in it. */
export function PageFooter({ inTabs = false, children }: PageFooterProps) {
  const { bottom } = useSafeAreaInsets()
  return <View style={[styles.footer, { paddingBottom: inTabs ? 8 : Math.max(bottom, 8) + 8 }]}>{children}</View>
}

const styles = StyleSheet.create({ footer: { paddingHorizontal: SCREEN.paddingX, paddingTop: 10, gap: STACK_GAP } })
