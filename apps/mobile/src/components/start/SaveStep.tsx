import { Linking, Platform, StyleSheet, Text, View } from 'react-native'
import { privacyPolicy, termsOfService } from '@fit-nation/legal'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { showToast } from '../../lib/toast'
import { AppleMark, GoogleMark, useSocialSignIn } from '../ui/SocialAuthButtons'
import { AnswerPill } from './AnswerPill'
import { timeline } from './motion'
import { Rise } from './Rise'
import { START } from './tokens'

/** The last step for someone new: an account for the answers, one tap with Google or Apple. */
export function SaveStep({ delay, onEmail }: { delay: number; onEmail: () => void }) {
  const { loginWithSocial } = useAuth()
  const { signInWith, loading } = useSocialSignIn({
    onSuccess: loginWithSocial,
    onError: (_, message) => showToast(message ?? 'Sign in failed. Please try again.', 'error'),
  })
  const after = (i: number) => delay + i * timeline(true, 1).betweenAnswers

  return (
    <>
      <View style={styles.column}>
        <Rise delay={after(0)}>
          <AnswerPill
            label="Continue with Google"
            icon={<GoogleMark size={20} />}
            loading={loading === 'google'}
            disabled={loading !== null}
            onPress={() => void signInWith('google')}
          />
        </Rise>
        {Platform.OS === 'ios' && (
          <Rise delay={after(1)}>
            <AnswerPill
              label="Continue with Apple"
              icon={<AppleMark size={20} />}
              loading={loading === 'apple'}
              disabled={loading !== null}
              onPress={() => void signInWith('apple')}
            />
          </Rise>
        )}
        <Rise delay={after(2)}>
          <AnswerPill label="Use My Email" disabled={loading !== null} onPress={onEmail} />
        </Rise>
      </View>
      <Rise delay={after(3)} style={styles.bottom}>
        <AgreeLine />
      </Rise>
    </>
  )
}

/** The small print under every way to make an account. */
export function AgreeLine() {
  const { colors } = useTheme()
  const link = { color: colors.primary, textDecorationLine: 'underline' } as const
  return (
    <Text style={[styles.agree, { color: colors.textSecondary }]}>
      By continuing you agree to our{' '}
      <Text accessibilityRole="link" onPress={() => Linking.openURL(termsOfService.canonicalUrl)} style={link}>Terms</Text>
      {' '}and{' '}
      <Text accessibilityRole="link" onPress={() => Linking.openURL(privacyPolicy.canonicalUrl)} style={link}>Privacy Policy</Text>.
    </Text>
  )
}

const styles = StyleSheet.create({
  column: { alignItems: 'flex-end', gap: START.answer.gap, marginTop: 10 },
  bottom: { marginTop: 'auto', paddingTop: 16 },
  agree: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
})
