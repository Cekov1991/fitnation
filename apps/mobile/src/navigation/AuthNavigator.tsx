import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { WelcomeScreen } from '../screens/placeholders/WelcomeScreen'
import { LoginScreen } from '../screens/placeholders/LoginScreen'
import { RegisterScreen } from '../screens/placeholders/RegisterScreen'
import { ForgotPasswordScreen } from '../screens/placeholders/ForgotPasswordScreen'
import { ResetPasswordScreen } from '../screens/placeholders/ResetPasswordScreen'
import { useSignedInBefore } from '../lib/signedInBefore'
import type { AuthStackParamList } from './types'

const Stack = createNativeStackNavigator<AuthStackParamList>()

export function AuthNavigator() {
  const signedInBefore = useSignedInBefore()
  // One read from the phone, behind the splash: better nothing for a moment
  // than the wrong first screen.
  if (signedInBefore === null) return null

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={signedInBefore ? 'Login' : 'Welcome'}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    </Stack.Navigator>
  )
}
