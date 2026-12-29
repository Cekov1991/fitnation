import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { resetPasswordSchema, type ResetPasswordFormData, authApi, failureOf, firstFieldError } from '@fit-nation/shared'
import { STACK_GAP } from '../../constants/layout'
import { AuthPage } from '../../components/ui/AuthPage'
import { Button } from '../../components/ui/Button'
import { FormError } from '../../components/ui/FormError'
import { PasswordInput } from '../../components/ui/PasswordInput'
import type { AuthScreenProps } from '../../navigation/types'

export function ResetPasswordScreen({ navigation, route }: AuthScreenProps<'ResetPassword'>) {
  const token = route.params?.token ?? ''
  const email = route.params?.email ?? ''

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isInvalidLink, setIsInvalidLink] = useState(false)

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', password_confirmation: '' },
  })

  // Auto-redirect to Login 2s after success
  useEffect(() => {
    if (!success) return
    const t = setTimeout(() => navigation.replace('Login'), 2000)
    return () => clearTimeout(t)
  }, [success, navigation])

  async function onSubmit(data: ResetPasswordFormData) {
    setError(null)
    setIsInvalidLink(false)
    try {
      await authApi.resetPassword({
        token,
        email: decodeURIComponent(email),
        password: data.password,
        password_confirmation: data.password_confirmation,
      })
      setSuccess(true)
    } catch (e) {
      const failure = failureOf(e)
      const passwordError = firstFieldError(failure, 'password') ?? firstFieldError(failure, 'password_confirmation')
      // A validation failure that is not about the password is about the link:
      // the token or the email it was issued for. No message parsing needed.
      if (failure.kind === 'validation' && !passwordError) {
        setError('This password reset link is invalid or has expired.')
        setIsInvalidLink(true)
      } else {
        setError(passwordError ?? failure.message)
      }
    }
  }

  const requestNewLink = () => navigation.navigate('ForgotPassword')

  // Missing token or email — link is incomplete
  if (!token || !email) {
    return (
      <AuthPage
        title="Missing reset link"
        subtitle="This page needs a valid reset link. If your link expired or didn't open correctly, request a new one."
      >
        <Button label="Request a New Link" onPress={requestNewLink} />
        <Button label="Back to Sign in" variant="ghost" onPress={() => navigation.navigate('Login')} />
      </AuthPage>
    )
  }

  if (success) {
    return (
      <AuthPage title="Password reset" subtitle="Your password has been reset. Redirecting you to sign in...">
        <Button label="Go to Sign in Now" variant="secondary" onPress={() => navigation.replace('Login')} />
      </AuthPage>
    )
  }

  return (
    <AuthPage title="New password" subtitle="Enter your new password below.">
      <FormError message={error} />
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, value } }) => (
          <PasswordInput
            label="New password"
            value={value}
            onChangeText={onChange}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            error={errors.password?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="password_confirmation"
        render={({ field: { onChange, value } }) => (
          <PasswordInput
            label="Confirm password"
            value={value}
            onChangeText={onChange}
            autoComplete="new-password"
            placeholder="Confirm your password"
            error={errors.password_confirmation?.message}
          />
        )}
      />
      <Button label="Reset Password" loading={isSubmitting} onPress={handleSubmit(onSubmit)} />
      {/* A link that is no longer good leaves this as the only way on, so it gets an outline. */}
      <Button
        label="Request a New Link"
        variant={isInvalidLink ? 'secondary' : 'ghost'}
        onPress={requestNewLink}
        style={isInvalidLink && { marginTop: STACK_GAP }}
      />
    </AuthPage>
  )
}
