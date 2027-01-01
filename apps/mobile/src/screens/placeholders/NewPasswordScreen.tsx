import { useRef, useState } from 'react'
import type { TextInput } from 'react-native'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { newPasswordSchema, type NewPasswordFormData, failureOf, firstFieldError } from '@fit-nation/shared'
import { AuthPage } from '../../components/ui/AuthPage'
import { Button } from '../../components/ui/Button'
import { FormError } from '../../components/ui/FormError'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { useAuth } from '../../context/AuthContext'
import { useKeyboardOnArrival } from '../../hooks/useKeyboardOnArrival'
import { showToast } from '../../lib/toast'
import type { AuthScreenProps } from '../../navigation/types'

/** The new password, once the code was right. Saving it signs in, which takes this page away. */
export function NewPasswordScreen({ navigation, route }: AuthScreenProps<'NewPassword'>) {
  const { email, code } = route.params
  const { login, loginWithCode } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const fieldRef = useRef<TextInput>(null)
  useKeyboardOnArrival(fieldRef)

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<NewPasswordFormData>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '' },
  })

  async function onSubmit({ password }: NewPasswordFormData) {
    setError(null)
    try {
      await loginWithCode({ email, code, password })
    } catch (e) {
      const failure = failureOf(e)
      const codeError = firstFieldError(failure, 'code')
      if (!codeError) {
        setError(firstFieldError(failure, 'password') ?? failure.message)
        return
      }
      // It was right a moment ago. Used up by a first try whose answer got lost? Then this password works already.
      const isIn = await login(email, password).then(() => true, () => false)
      if (isIn) return
      showToast(codeError, 'error')
      navigation.goBack()
    }
  }

  return (
    <AuthPage title="New password" subtitle="At least 8 characters.">
      <FormError message={error} />
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, value } }) => (
          <PasswordInput
            label="Password"
            value={value}
            onChangeText={onChange}
            autoComplete="new-password"
            error={errors.password?.message}
            returnKeyType="done"
            onSubmitEditing={handleSubmit(onSubmit)}
            inputRef={fieldRef}
          />
        )}
      />
      <Button label="Save and Sign in" loading={isSubmitting} onPress={handleSubmit(onSubmit)} />
    </AuthPage>
  )
}
