import { useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail } from 'lucide-react-native'
import { forgotPasswordSchema, type ForgotPasswordFormData, authApi, failureOf, firstFieldError } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { TYPE } from '../../constants/type'
import { AuthPage } from '../../components/ui/AuthPage'
import { Button } from '../../components/ui/Button'
import { FormError } from '../../components/ui/FormError'
import { Input } from '../../components/ui/Input'
import type { AuthScreenProps } from '../../navigation/types'

const SUCCESS_MESSAGE =
  "If an account exists for this email, we've sent a password reset link."

export function ForgotPasswordScreen({ navigation }: AuthScreenProps<'ForgotPassword'>) {
  const { colors } = useTheme()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  async function onSubmit(data: ForgotPasswordFormData) {
    setError(null)
    setSuccess(false)
    try {
      await authApi.forgotPassword(data.email)
      setSuccess(true)
    } catch (e) {
      // Only surface a validation failure on the email; everything else shows generic success
      const failure = failureOf(e)
      const emailError = firstFieldError(failure, 'email')
      if (failure.kind === 'validation' && emailError) {
        setError(emailError)
        return
      }
      // Avoid email enumeration — show success for all other errors
      setSuccess(true)
    }
  }

  const toSignIn = () => navigation.navigate('Login')

  if (success) {
    return (
      <AuthPage title="Check your email">
        <Text style={[styles.message, { color: colors.textPrimary }]}>{SUCCESS_MESSAGE}</Text>
        <Button label="Back to Sign in" onPress={toSignIn} />
      </AuthPage>
    )
  }

  return (
    <AuthPage title="Forgot password?" subtitle="Enter your email and we'll send you a link to reset your password.">
      <FormError message={error} />
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, value } }) => (
          <Input
            label="Email address"
            value={value}
            onChangeText={onChange}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            leftIcon={<Mail color={colors.textMuted} size={18} />}
          />
        )}
      />
      <Button label="Send Reset Link" loading={isSubmitting} onPress={handleSubmit(onSubmit)} />
      <Button label="Back to Sign in" variant="ghost" onPress={toSignIn} />
    </AuthPage>
  )
}

const styles = StyleSheet.create({ message: { ...TYPE.body, marginBottom: 24 } })
