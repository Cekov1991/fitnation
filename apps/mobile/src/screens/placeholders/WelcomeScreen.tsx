import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { DarkScene } from '../../components/start/DarkScene'
import { Say } from '../../components/start/Say'
import { Button } from '../../components/ui/Button'
import { SCREEN } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'
import type { AuthScreenProps } from '../../navigation/types'

/**
 * The first screen on a new phone: what the app does in two lines, and the way
 * into the start chat. People who have signed in here before skip it
 * (AuthNavigator).
 */
export function WelcomeScreen(props: AuthScreenProps<'Welcome'>) {
  return (
    <DarkScene>
      <Welcome {...props} />
    </DarkScene>
  )
}

function Welcome({ navigation }: AuthScreenProps<'Welcome'>) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgBase, paddingTop: insets.top, paddingBottom: insets.bottom + 12 }]}>
      <ScrollView contentContainerStyle={styles.text} showsVerticalScrollIndicator={false} alwaysBounceVertical={false}>
        <Image source={require('../../../assets/logo.png')} style={styles.logo} contentFit="contain" accessibilityLabel="Fit Nation" />
        <Say>You already go to the gym. Fit Nation makes sure it's actually working.</Say>
        <Text style={[styles.subhead, { color: colors.textPrimary }]}>
          A plan for every session, and it tells you when to go heavier.
        </Text>
      </ScrollView>
      <Button label="Get Started" onPress={() => navigation.navigate('Start')} />
      <Button label="I Already Have an Account" variant="ghost" size="sm" onPress={() => navigation.navigate('Login')} />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: SCREEN.paddingX },
  text: { flexGrow: 1, justifyContent: 'center' },
  logo: { width: 64, height: 64, marginBottom: 12 },
  subhead: { fontSize: 15, lineHeight: 21, marginTop: 8, marginBottom: 20, opacity: 0.85 },
})
