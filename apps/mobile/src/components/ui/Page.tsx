import type { ReactNode } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { SafeAreaView, type Edge } from 'react-native-safe-area-context'
import { useTheme } from '../../context/ThemeContext'
import { PageGlow } from './PageGlow'

interface PageProps {
  edges?: readonly Edge[]
  /** One of the five tabs: the tab navigator draws the black and the glow once, behind all of them. */
  inTabs?: boolean
  /** A photo or video fills the top of the page. */
  underPhoto?: boolean
  style?: StyleProp<ViewStyle>
  children: ReactNode
}

/** A quiet page: black, with the glow, inside the phone's safe area. A workout under way has neither glow nor this. */
export function Page({ edges = ['top'], inTabs = false, underPhoto = false, style, children }: PageProps) {
  const { colors } = useTheme()
  return (
    <View style={[styles.fill, !inTabs && { backgroundColor: colors.bgBase }]}>
      {!inTabs && <PageGlow underPhoto={underPhoto} />}
      <SafeAreaView edges={edges} style={[styles.fill, style]}>
        {children}
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({ fill: { flex: 1 } })
