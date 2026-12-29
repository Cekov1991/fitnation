import type { ReactNode } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import { SCREEN } from '../../constants/layout'
import { Page } from './Page'
import { PageFooter } from './PageFooter'
import { PageTitle, ScreenBar } from './ScreenHeader'

interface FormPageProps {
  title: ReactNode
  subtitle?: ReactNode
  onBack: () => void
  /** The button that saves: always in sight, also over the keyboard. */
  footer?: ReactNode
  /** The fields. */
  children: ReactNode
}

/** A page to fill something in: a way back, a title, fields, and the button that saves them. */
export function FormPage({ title, subtitle, onBack, footer, children }: FormPageProps) {
  return (
    <Page>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <View style={styles.bar}>
          <ScreenBar onBack={onBack} />
        </View>
        <ScrollView style={styles.fill} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <PageTitle title={title} subtitle={subtitle} />
          {children}
        </ScrollView>
        {footer && <PageFooter>{footer}</PageFooter>}
      </KeyboardAvoidingView>
    </Page>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { paddingHorizontal: SCREEN.paddingX },
  content: { flexGrow: 1, paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom },
})
