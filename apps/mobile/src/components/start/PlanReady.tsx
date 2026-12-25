import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { WORKOUT_DURATION_OPTIONS, labelFor, withAlpha } from '@fit-nation/shared'
import { RADIUS, SCREEN } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'
import type { PlanPage } from '../../screens/Onboarding/planPage'
import type { StartAnswers } from '../../screens/Onboarding/startAnswers'
import { goalName } from '../../screens/Onboarding/startQuestions'
import { EXERCISE_ROW, ExerciseRow } from '../exercises/ExerciseRow'
import { Button } from '../ui/Button'
import { Rise } from './Rise'
import { Say } from './Say'

interface PlanReadyProps {
  plan: PlanPage
  answers: StartAnswers
  /** "7 days free", when the plan came with them. */
  freeDays: string | null
  /** Without access to the app yet, there is only one way on. */
  hasAccess: boolean
  isStarting: boolean
  onStart: () => void
  onLeave: () => void
}

/** The end of the start: the plan that was just made, and its first workout one tap away. */
export function PlanReady({ plan, answers, freeDays, hasAccess, isStarting, onStart, onLeave }: PlanReadyProps) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const days = plan.days.length
  const minutes = labelFor(WORKOUT_DURATION_OPTIONS, answers.workout_duration_minutes).replace(' min', '')
  // One after the other, from the title down.
  let piece = 0
  const next = () => ({ delay: 60 + 70 * piece++, duration: 340 })

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SCREEN.paddingBottom }]} showsVerticalScrollIndicator={false}>
      <Rise {...next()}>
        <Text style={[styles.over, { color: colors.textSecondary }]}>Your plan</Text>
      </Rise>
      <Rise {...next()}>
        <Say>{goalName(answers.fitness_goal)}</Say>
      </Rise>
      <Rise {...next()} style={styles.facts}>
        <Fact value={String(days)} label={`${days === 1 ? 'day' : 'days'} a week`} />
        <Fact value={minutes} label="minutes" />
        <Fact value={String(plan.weeks)} label="weeks" />
      </Rise>
      <View style={styles.days}>
        {plan.days.map((day, i) => (
          <Rise key={day.templateId} {...next()}>
            {i === 0 ? (
              <LinearGradient
                colors={[withAlpha(colors.primary, 0.35), withAlpha(colors.secondary, 0.25)]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.first}
              >
                <ExerciseRow surface="plain" name={day.title} image={day.image} meta={day.muscles} />
              </LinearGradient>
            ) : (
              <ExerciseRow name={day.title} image={day.image} meta={day.muscles} />
            )}
          </Rise>
        ))}
      </View>
      <Rise {...next()} style={styles.foot}>
        {freeDays && <Text style={[styles.free, { color: colors.textPrimary }]}>{freeDays}. No card needed.</Text>}
        {hasAccess ? (
          <>
            <Button label="Start My First Workout" loading={isStarting} onPress={onStart} />
            <Button label="Look Around First" variant="ghost" size="sm" disabled={isStarting} onPress={onLeave} />
          </>
        ) : (
          <Button label="Continue" onPress={onLeave} />
        )}
      </Rise>
    </ScrollView>
  )
}

function Fact({ value, label }: { value: string; label: string }) {
  const { colors } = useTheme()
  return (
    <View style={[styles.fact, { backgroundColor: colors.bgSurface }]}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.factValue, { color: colors.textPrimary }]}>{value}</Text>
      <Text numberOfLines={1} style={[styles.factLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: SCREEN.paddingX, paddingTop: SCREEN.paddingTop },
  over: { fontSize: 15, lineHeight: 21 },
  facts: { flexDirection: 'row', gap: 8, marginVertical: 16 },
  fact: { flex: 1, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6, borderRadius: RADIUS.row },
  factValue: { fontSize: 20, fontWeight: '700' },
  factLabel: { fontSize: 13, marginTop: 2 },
  days: { gap: EXERCISE_ROW.rowGap },
  first: { borderRadius: EXERCISE_ROW.radius },
  foot: { marginTop: 'auto', paddingTop: 20, gap: 8 },
  free: { fontSize: 15, fontWeight: '600', textAlign: 'center', marginBottom: 4 },
})
