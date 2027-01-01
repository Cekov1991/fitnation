import { useEffect, useState } from 'react'
import { AppState, ScrollView, StyleSheet, Text } from 'react-native'
import { authApi, failureOf } from '@fit-nation/shared'
import { Key } from '../../components/ui/Big'
import { Button } from '../../components/ui/Button'
import { Page } from '../../components/ui/Page'
import { PageFooter } from '../../components/ui/PageFooter'
import { ScreenHeader } from '../../components/ui/ScreenHeader'
import { SCREEN, STACK_GAP } from '../../constants/layout'
import { TYPE } from '../../constants/type'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { showToast } from '../../lib/toast'
import type { AppScreenProps } from '../../navigation/types'

const SEND_AGAIN_AFTER_S = 60
const LOOK_EVERY_MS = 10_000

/**
 * The email that isn't confirmed yet: where the link went, and what to do
 * without it. Opened from the red line on Profile, never in the way. Once the
 * link is tapped, on this phone or anywhere else, the page closes itself.
 */
export function EmailVerificationScreen({ navigation }: AppScreenProps<'EmailVerification'>) {
  const { user, refreshUser } = useAuth()
  const { colors } = useTheme()
  const [isSending, setIsSending] = useState(false)
  const [wait, setWait] = useState(0)

  const isConfirmed = !!user?.email_verified_at
  useEffect(() => {
    if (!isConfirmed) return
    showToast('Your email is confirmed.', 'success')
    navigation.goBack()
  }, [isConfirmed, navigation])

  // Coming back to the app asks by itself (AuthContext). This is for a link tapped on another device.
  useEffect(() => {
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') refreshUser().catch(() => {})
    }, LOOK_EVERY_MS)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (wait === 0) return
    const timer = setTimeout(() => setWait(wait - 1), 1_000)
    return () => clearTimeout(timer)
  }, [wait])

  async function sendAgain() {
    setIsSending(true)
    try {
      await authApi.resendVerificationEmail()
      setWait(SEND_AGAIN_AFTER_S)
      showToast('Sent. Give it a minute, and look in spam too.', 'success')
    } catch (e) {
      const failure = failureOf(e)
      // Refused only when it is confirmed already, which this phone then doesn't know yet.
      if (failure.kind === 'validation') await refreshUser().catch(() => {})
      else showToast(failure.message || "Couldn't send the email. Please try again.", 'error')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Page>
      <ScrollView style={styles.fill} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader
          title={<>Confirm your <Key>email</Key></>}
          subtitle={
            <>
              We sent a link to <Text style={[styles.email, { color: colors.textPrimary }]}>{user?.email}</Text>. Open that
              email, tap the button, and you&apos;re done.
            </>
          }
          onBack={() => navigation.goBack()}
        />
        <Text style={[styles.text, { color: colors.textSecondary }]}>Can&apos;t find it? Look in your spam folder.</Text>
        <Text style={[styles.text, { color: colors.textSecondary }]}>
          A confirmed email is how you get back in if you ever forget your password.
        </Text>
      </ScrollView>
      <PageFooter>
        <Button label={wait > 0 ? `Send Again in ${wait}s` : 'Send Again'} loading={isSending} disabled={wait > 0} onPress={sendAgain} />
        <Button variant="secondary" label="Change Email" onPress={() => navigation.navigate('EditProfileSection', { section: 'account' })} />
      </PageFooter>
    </Page>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: SCREEN.paddingX, paddingBottom: SCREEN.paddingBottom, gap: STACK_GAP },
  email: { fontWeight: '600' },
  text: TYPE.body,
})
