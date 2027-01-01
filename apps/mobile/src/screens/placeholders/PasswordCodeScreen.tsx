import { useCallback, useRef, useState } from 'react'
import { StyleSheet, Text, type TextInput } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { authApi, failureOf } from '@fit-nation/shared'
import { AuthPage } from '../../components/ui/AuthPage'
import { Button } from '../../components/ui/Button'
import { CodeInput } from '../../components/ui/CodeInput'
import { TYPE } from '../../constants/type'
import { useTheme } from '../../context/ThemeContext'
import { useCountdown } from '../../hooks/useCountdown'
import { useKeyboardOnArrival } from '../../hooks/useKeyboardOnArrival'
import { CODE_LENGTH } from '../../lib/passwordCode'
import { showToast } from '../../lib/toast'
import type { AuthScreenProps } from '../../navigation/types'

/** The code from the mail. The sixth digit checks it, so there is no button for that. */
export function PasswordCodeScreen({ navigation, route }: AuthScreenProps<'PasswordCode'>) {
  const { email, retryAfter } = route.params
  const { colors } = useTheme()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  const [isChecking, setIsChecking] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [wait, startWait] = useCountdown(retryAfter)
  const fieldRef = useRef<TextInput>(null)
  useKeyboardOnArrival(fieldRef)

  // Back from the new password: whatever brought them here, a code has to be typed again.
  useFocusEffect(useCallback(() => setCode(''), []))

  // A phone can hand over the same code twice, and a wrong one counts each time.
  const checkingRef = useRef(false)
  async function check(full: string) {
    if (checkingRef.current) return
    checkingRef.current = true
    setIsChecking(true)
    setError(undefined)
    try {
      await authApi.checkPasswordCode({ email, code: full })
      navigation.navigate('NewPassword', { email, code: full })
    } catch (e) {
      setError(failureOf(e).message)
      setCode('')
    } finally {
      checkingRef.current = false
      setIsChecking(false)
    }
  }

  function typed(next: string) {
    setCode(next)
    if (next.length === CODE_LENGTH) void check(next)
  }

  async function sendAgain() {
    setIsSending(true)
    try {
      const { retry_after } = await authApi.sendPasswordCode(email)
      startWait(retry_after)
      setError(undefined)
      setCode('')
      showToast('Sent. Give it a minute, and look in spam too.', 'success')
    } catch (e) {
      showToast(failureOf(e).message, 'error')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <AuthPage
      title="Check your email"
      subtitle={
        <>
          Type the 6-digit code we sent to <Text style={[styles.email, { color: colors.textPrimary }]}>{email}</Text>.
        </>
      }
    >
      <CodeInput label="6-digit code" value={code} onChange={typed} busy={isChecking} error={error} inputRef={fieldRef} />
      <Text style={[styles.hint, { color: colors.textSecondary }]}>Can&apos;t find it? Look in your spam folder.</Text>
      <Button
        label={wait > 0 ? `Send Again in ${wait}s` : 'Send Again'}
        variant="ghost"
        loading={isSending}
        disabled={wait > 0}
        onPress={sendAgain}
      />
    </AuthPage>
  )
}

const styles = StyleSheet.create({
  email: { fontWeight: '600' },
  hint: { ...TYPE.second, marginBottom: 6 },
})
