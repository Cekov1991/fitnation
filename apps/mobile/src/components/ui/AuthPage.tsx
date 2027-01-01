import type { ReactNode, RefObject } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import { Image } from 'expo-image'
import { SCREEN } from '../../constants/layout'
import { Page } from './Page'
import { PageTitle } from './ScreenHeader'

const logo = require('../../../assets/logo.png')

interface AuthPageProps {
  title: string
  subtitle?: ReactNode
  scrollRef?: RefObject<ScrollView | null>
  children?: ReactNode
}

/** A page on the way in or back in: the logo, one big line, and what there is to do. */
export function AuthPage({ title, subtitle, scrollRef, children }: AuthPageProps) {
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
          <Image source={logo} style={styles.logo} contentFit="contain" />
          <PageTitle title={title} subtitle={subtitle} />
          <View style={styles.body}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: SCREEN.paddingX, paddingTop: 28, paddingBottom: 48 },
  // It has air around it in the file; the words under it start at the page's edge.
  logo: { width: 72, height: 72, marginLeft: -9, marginBottom: 8 },
  body: { flexGrow: 1, marginTop: 8 },
})
