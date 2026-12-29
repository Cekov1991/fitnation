import { useState, type ReactNode, type RefObject } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import { Image } from 'expo-image'
import { SCREEN } from '../../constants/layout'
import { Page } from './Page'
import { PageFooter } from './PageFooter'
import { PageTitle } from './ScreenHeader'

const localLogo = require('../../../assets/logo.png')

interface AuthPageProps {
  title: string
  subtitle?: ReactNode
  /** A partner's logo; without one the app's own. */
  logoUrl?: string | null
  scrollRef?: RefObject<ScrollView | null>
  /** Buttons that stay in sight. */
  footer?: ReactNode
  children?: ReactNode
}

/** A page on the way in or back in: the logo, one big line, and what there is to do. */
export function AuthPage({ title, subtitle, logoUrl, scrollRef, footer, children }: AuthPageProps) {
  // A partner logo that fails to load (a missing file on the server) would
  // leave a blank square above the title; fall back to the app's own logo.
  const [logoFailed, setLogoFailed] = useState(false)
  return (
    <Page>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <ScrollView
          ref={scrollRef}
          style={styles.fill}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Image
            source={logoUrl && !logoFailed ? logoUrl : localLogo}
            onError={() => setLogoFailed(true)}
            style={[styles.logo, !(logoUrl && !logoFailed) && styles.own]}
            contentFit="contain"
          />
          <PageTitle title={title} subtitle={subtitle} />
          <View style={styles.body}>{children}</View>
        </ScrollView>
        {footer && <PageFooter>{footer}</PageFooter>}
      </KeyboardAvoidingView>
    </Page>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: SCREEN.paddingX, paddingTop: 28, paddingBottom: 48 },
  logo: { width: 72, height: 72, borderRadius: 16, marginBottom: 8 },
  // The app's own has air around it in the file; the words under it start at the page's edge.
  own: { marginLeft: -9 },
  body: { flexGrow: 1, marginTop: 8 },
})
