import { useRef, useState } from 'react'
import { Linking, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail } from 'lucide-react-native'
import { privacyPolicy, termsOfService } from '@fit-nation/legal'
import { loginSchema, type LoginFormData } from '@fit-nation/shared'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { TYPE } from '../../constants/type'
import { AuthPage } from '../../components/ui/AuthPage'
import { Button } from '../../components/ui/Button'
import { FormError } from '../../components/ui/FormError'
import { Input } from '../../components/ui/Input'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { SocialAuthButtons } from '../../components/ui/SocialAuthButtons'
import type { AuthScreenProps } from '../../navigation/types'

export function LoginScreen({ navigation }: AuthScreenProps<'Login'>) {
  const { login, loginWithSocial } = useAuth()
  const { colors } = useTheme()
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<ScrollView>(null)
  const passwordRef = useRef<TextInput>(null)
  const passwordContainerRef = useRef<View>(null)

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  async function onSubmit(data: LoginFormData) {
    try {
      setError(null)
      await login(data.email, data.password)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Invalid email or password'
      setError(msg)
    }
  }

  return (
    <AuthPage title="Welcome Back" subtitle="Sign in to Fit Nation" scrollRef={scrollRef}>
      <FormError message={error} />

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, value } }) => (
          <Input
            label="Email Address"
            value={value}
            onChangeText={onChange}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            leftIcon={<Mail color={colors.textMuted} size={18} />}
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            blurOnSubmit={false}
          />
        )}
      />

      <View ref={passwordContainerRef}>
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, value } }) => (
            <PasswordInput
              label="Password"
              value={value}
              onChangeText={onChange}
              autoComplete="password"
              placeholder="Enter your password"
              error={errors.password?.message}
              returnKeyType="done"
              onSubmitEditing={handleSubmit(onSubmit)}
              inputRef={passwordRef}
              onFocusScroll={() => {
                setTimeout(() => {
                  passwordContainerRef.current?.measureLayout(
                    scrollRef.current as any,
                    (_x, y) => {
                      scrollRef.current?.scrollTo({ y: y - 16, animated: true })
                    },
                    () => scrollRef.current?.scrollToEnd({ animated: true }),
                  )
                }, 150)
              }}
            />
          )}
        />
      </View>

      <Text
        accessibilityRole="button"
        style={[styles.text, styles.link, styles.forgot, { color: colors.primary }]}
        onPress={() => navigation.navigate('ForgotPassword')}
      >
        Forgot password?
      </Text>

      <Button label="Sign in" loading={isSubmitting} onPress={handleSubmit(onSubmit)} />

      <SocialAuthButtons
        onSuccess={async (provider, token, name) => {
          setError(null)
          await loginWithSocial(provider, token, name)
        }}
        onError={(_, message) => setError(message ?? 'Social sign in failed.')}
      />

      <View style={styles.signUp}>
        <Text style={[styles.text, { color: colors.textSecondary }]}>Don't have an account? </Text>
        <Text
          accessibilityRole="button"
          style={[styles.text, styles.link, { color: colors.primary }]}
          onPress={() => navigation.navigate('Start')}
        >
          Sign up
        </Text>
      </View>

      <Text style={[styles.agree, { color: colors.textSecondary }]}>
        By signing in, you agree to our{' '}
        <Text accessibilityRole="link" onPress={() => Linking.openURL(termsOfService.canonicalUrl)} style={[styles.under, { color: colors.primary }]}>
          Terms of Service
        </Text>
        {' '}and{' '}
        <Text accessibilityRole="link" onPress={() => Linking.openURL(privacyPolicy.canonicalUrl)} style={[styles.under, { color: colors.primary }]}>
          Privacy Policy
        </Text>
      </Text>
    </AuthPage>
  )
}

const styles = StyleSheet.create({
  text: TYPE.second,
  link: { fontWeight: '600' },
  // As high as a finger needs.
  forgot: { alignSelf: 'flex-end', paddingVertical: 12, marginTop: -14, marginBottom: 8 },
  signUp: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  agree: { fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: 'auto', paddingTop: 32 },
  under: { textDecorationLine: 'underline' },
})
