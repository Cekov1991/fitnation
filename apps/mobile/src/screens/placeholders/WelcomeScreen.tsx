import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { TrendingUp } from 'lucide-react-native'
import { defaultUnitSystem, weightUnitLabel } from '@fit-nation/shared'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { SectionLabel } from '../../components/ui/SectionLabel'
import { SCREEN, SECTION_GAP, STACK_GAP } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'
import { currentTimezone } from '../../lib/notifications'
import type { AuthScreenProps } from '../../navigation/types'

/** What the example card shows: round numbers in the unit this phone will be asked in. */
const EXAMPLE = {
  metric: { last: 30, next: 32.5 },
  imperial: { last: 65, next: 70 },
} as const

/**
 * The first screen on a new phone: what the app does, before it asks for an
 * account. People who have signed in here before skip it (AuthNavigator).
 */
export function WelcomeScreen({ navigation }: AuthScreenProps<'Welcome'>) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const unitSystem = defaultUnitSystem(currentTimezone())
  const unit = weightUnitLabel(unitSystem)
  const { last, next } = EXAMPLE[unitSystem]

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.bgBase }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Image source={require('../../../assets/logo.png')} style={styles.logo} contentFit="contain" accessibilityLabel="Fit Nation" />

        <Text style={[styles.headline, { color: colors.textPrimary }]}>
          You already go to the gym. Fit Nation makes sure it's actually working.
        </Text>
        <Text style={[styles.subhead, { color: colors.textSecondary }]}>
          A plan for every session, and it tells you when to go heavier.
        </Text>

        <Card variant="summary">
          <SectionLabel tone="muted">Example</SectionLabel>
          <Text style={[styles.exercise, { color: colors.textPrimary }]}>Dumbbell Bench Press</Text>
          <View style={styles.row}>
            <Text style={[styles.when, { color: colors.textSecondary }]}>Last time</Text>
            <Text style={[styles.sets, { color: colors.textSecondary }]}>{`3 sets × 12 reps × ${last} ${unit}`}</Text>
          </View>
          <View style={styles.row}>
            <Text style={[styles.when, { color: colors.textPrimary }]}>Today</Text>
            <TrendingUp size={16} color={colors.success} />
            <Text style={[styles.sets, { color: colors.success }]}>{`3 sets × 8 reps × ${next} ${unit}`}</Text>
          </View>
          <Text style={[styles.reason, { color: colors.textSecondary }]}>You got every rep last time, so today you go heavier.</Text>
        </Card>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Button label="Get Started" onPress={() => navigation.navigate('Register')} />
        <Button label="I Already Have an Account" variant="ghost" size="sm" onPress={() => navigation.navigate('Login')} />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: SCREEN.paddingX, paddingVertical: SECTION_GAP },
  logo: { width: 88, height: 88, borderRadius: 16, marginBottom: SECTION_GAP },
  headline: { fontSize: 28, fontWeight: '800', lineHeight: 34 },
  subhead: { fontSize: 15, marginTop: 8, marginBottom: SECTION_GAP, lineHeight: 21 },

  exercise: { fontSize: 16, fontWeight: '700', marginBottom: STACK_GAP },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  when: { flex: 1, fontSize: 14, fontWeight: '600' },
  sets: { fontSize: 14, fontWeight: '700' },
  reason: { fontSize: 13, lineHeight: 18, marginTop: 4 },

  footer: { paddingHorizontal: SCREEN.paddingX, paddingTop: 8, gap: 4 },
})
