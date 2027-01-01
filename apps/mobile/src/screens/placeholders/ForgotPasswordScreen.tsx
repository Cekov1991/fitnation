import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail } from 'lucide-react-native'
import { forgotPasswordSchema, type ForgotPasswordFormData, authApi, failureOf } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { AuthPage } from '../../components/ui/AuthPage'
import { Button } from '../../components/ui/Button'
import { FormError } from '../../components/ui/FormError'
import { Input } from '../../components/ui/Input'
import type { AuthScreenProps } from '../../navigation/types'

export function ForgotPasswordScreen({ navigation }: AuthScreenProps<'ForgotPassword'>) {
  const { colors } = useTheme()
  const [error, setError] = useState<string | null>(null)

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  // The answer is the same with and without an account, so the code page opens for every address.
  async function onSubmit({ email }: ForgotPasswordFormData) {
    setError(null)
    try {
      const { retry_after } = await authApi.sendPasswordCode(email)
      navigation.navigate('PasswordCode', { email, retryAfter: retry_after })
    } catch (e) {
      setError(failureOf(e).message)
    }
  }

  return (
    <AuthPage title="Forgot password?" subtitle="Enter your email and we'll send you a 6-digit code.">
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
      <Button label="Send Code" loading={isSubmitting} onPress={handleSubmit(onSubmit)} />
      <Button label="Back to Sign in" variant="ghost" onPress={() => navigation.navigate('Login')} />
    </AuthPage>
  )
}
