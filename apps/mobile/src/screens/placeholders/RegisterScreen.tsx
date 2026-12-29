import { useRef, useState } from 'react'
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as SecureStore from 'expo-secure-store'
import { AlertCircle, Eye, EyeOff, Lock, Mail, User } from 'lucide-react-native'
import { AUTH_TOKEN_KEY, authApi, profileApi, registerSchema, withAlpha, type RegisterFormData } from '@fit-nation/shared'
import { AgreeLine } from '../../components/start/SaveStep'
import { Say } from '../../components/start/Say'
import { StartScene } from '../../components/start/StartScene'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { RADIUS, SCREEN, SECTION_GAP } from '../../constants/layout'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { identifyRevenueCatUser } from '../../lib/revenuecat'
import { readStartAnswers, saveStartAnswers, useStartAnswers } from '../../lib/startAnswersStore'
import type { AuthScreenProps } from '../../navigation/types'
import { profilePayload } from '../Onboarding/startAnswers'

/** Longer than any first name, shorter than a line on the dashboard. */
const FIRST_NAME_MAX_LENGTH = 40

/** "Use My Email" at the end of the start chat: the three things an account needs from someone typing. */
export function RegisterScreen({ navigation }: AuthScreenProps<'Register'>) {
  return (
    <StartScene progress={1} onBack={navigation.canGoBack() ? navigation.goBack : undefined}>
      <RegisterForm onSignIn={() => navigation.navigate('Login')} />
    </StartScene>
  )
}

function RegisterForm({ onSignIn }: { onSignIn: () => void }) {
  const { setUser } = useAuth()
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()

  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  // Someone who signed out to correct their email has typed it before.
  const answered = useStartAnswers()
  const [firstName, setFirstName] = useState(answered?.name ?? '')
  const scrollRef = useRef<ScrollView>(null)
  const emailRef = useRef<TextInput>(null)
  const passwordRef = useRef<TextInput>(null)

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    // partner_id 1 is the House Partner — the registration default every plain
    // signup lands on.
    defaultValues: { email: '', password: '', partner_id: 1 },
  })

  async function onSubmit(data: RegisterFormData) {
    try {
      setError(null)
      const response = await authApi.register(data)
      await SecureStore.setItemAsync(AUTH_TOKEN_KEY, response.token)
      await sendAnswers(firstName.trim())
      setUser(response.user)
      // Attach the RevenueCat identity now — without this, a purchase made
      // before the next cold start would land on an anonymous app_user_id.
      await identifyRevenueCatUser(String(response.user.id))
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Registration failed'
      setError(msg)
    }
  }

  const inputs = { keyboardAppearance: 'dark', blurOnSubmit: false } as const
  return (
    <KeyboardAvoidingView style={styles.fill} behavior="padding">
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SCREEN.paddingBottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.title}>
          <Say>Where should we *save it*?</Say>
        </View>

        {error && (
          <View style={[styles.error, { backgroundColor: withAlpha(colors.error, 0.094), borderColor: withAlpha(colors.error, 0.188) }]}>
            <AlertCircle color={colors.error} size={18} />
            <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
          </View>
        )}

        <Input
          {...inputs}
          label="First Name"
          value={firstName}
          onChangeText={setFirstName}
          placeholder="Your first name"
          autoCapitalize="words"
          autoComplete="given-name"
          textContentType="givenName"
          autoCorrect={false}
          maxLength={FIRST_NAME_MAX_LENGTH}
          leftIcon={<User color={colors.textMuted} size={18} />}
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
        />

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, value } }) => (
            <Input
              {...inputs}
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
              inputRef={emailRef}
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, value } }) => (
            <Input
              {...inputs}
              label="Password"
              value={value}
              onChangeText={onChange}
              secureTextEntry={!showPassword}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              error={errors.password?.message}
              leftIcon={<Lock color={colors.textMuted} size={18} />}
              returnKeyType="done"
              onSubmitEditing={handleSubmit(onSubmit)}
              inputRef={passwordRef}
              onFocusScroll={() => {
                setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120)
              }}
              rightElement={
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff color={colors.textMuted} size={18} /> : <Eye color={colors.textMuted} size={18} />}
                </TouchableOpacity>
              }
            />
          )}
        />

        <Button label="Create Account" loading={isSubmitting} onPress={handleSubmit(onSubmit)} />

        <View style={styles.signIn}>
          <Text style={[styles.text, { color: colors.textSecondary }]}>Already have an account? </Text>
          <Text accessibilityRole="button" style={[styles.text, styles.link, { color: colors.primary }]} onPress={onSignIn}>
            Sign in
          </Text>
        </View>

        <View style={styles.bottom}>
          <AgreeLine />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

/**
 * The answers go to the new account at once, name included, so the plan can be
 * made on whichever phone the email gets confirmed on. Behind the scenes and
 * best effort: they are on this phone too, and sent again with the plan.
 */
async function sendAnswers(name: string) {
  const answers = await readStartAnswers()
  if (answers) await saveStartAnswers({ ...answers, name })
  if (answers || name) void profileApi.updateProfile(answers ? profilePayload({ ...answers, name }) : { name }).catch(() => {})
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: SCREEN.paddingX, paddingTop: 8 },
  title: { marginBottom: SECTION_GAP },
  error: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, marginBottom: 16, borderRadius: RADIUS.control, borderWidth: 1 },
  errorText: { flex: 1, fontSize: 14 },
  signIn: { flexDirection: 'row', justifyContent: 'center', marginTop: SECTION_GAP },
  text: { fontSize: 14, lineHeight: 20 },
  link: { fontWeight: '600' },
  bottom: { marginTop: 'auto', paddingTop: SECTION_GAP },
})
