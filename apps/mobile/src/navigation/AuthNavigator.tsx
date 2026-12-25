import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { DARK_SCENE } from '../components/start/tokens'
import { WelcomeScreen } from '../screens/placeholders/WelcomeScreen'
import { StartScreen } from '../screens/placeholders/StartScreen'
import { LoginScreen } from '../screens/placeholders/LoginScreen'
import { RegisterScreen } from '../screens/placeholders/RegisterScreen'
import { ForgotPasswordScreen } from '../screens/placeholders/ForgotPasswordScreen'
import { ResetPasswordScreen } from '../screens/placeholders/ResetPasswordScreen'
import { useSignedInBefore } from '../lib/signedInBefore'
import { useStartAnswers } from '../lib/startAnswersStore'
import type { AuthStackParamList } from './types'

const Stack = createNativeStackNavigator<AuthStackParamList>()

export function AuthNavigator() {
  const signedInBefore = useSignedInBefore()
  const startAnswers = useStartAnswers()
  // One read from the phone, behind the splash: better nothing for a moment
  // than the wrong first screen.
  if (signedInBefore === null || startAnswers === undefined) return null
  // Answers without an account: they are one step from done, so that is where the app opens.
  const first = startAnswers ? 'Start' : signedInBefore ? 'Login' : 'Welcome'

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={first}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ contentStyle: DARK_SCENE }} />
      {/* Back is the question before, from the arrow and Android's own button; a swipe would leave the chat. */}
      <Stack.Screen name="Start" component={StartScreen} options={{ animation: 'fade', gestureEnabled: false, contentStyle: DARK_SCENE }} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} options={{ contentStyle: DARK_SCENE }} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    </Stack.Navigator>
  )
}
