import { useEffect, useMemo, useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { estimateWorkoutDuration, usePrograms, useStartSession } from '@fit-nation/shared'
import { DayTimePicker } from '../../components/first-workout/DayTimePicker'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { NotificationPermissionSheet } from '../../components/ui/NotificationPermissionSheet'
import { SectionLabel } from '../../components/ui/SectionLabel'
import { SkeletonBox } from '../../components/ui/SkeletonBox'
import { SCREEN, SECTION_GAP } from '../../constants/layout'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { Entitlement, useEntitlements } from '../../hooks/useEntitlements'
import { useNow } from '../../hooks/useNow'
import { dayOptions, hourOptions, pickedFrom, plannedMessage, REMIND_BEFORE_MINUTES, remindMeLabel, workoutTimeOn } from '../../lib/firstWorkout'
import { markFirstWorkoutAsked, planFirstWorkout, useFirstWorkout } from '../../lib/firstWorkoutReminder'
import { nextWorkoutOf } from '../../lib/nextWorkout'
import { getPermissionStatus } from '../../lib/notifications'
import { workoutMetaLine } from '../../lib/programOverview'
import { readPushPromptLastShownAt, shouldShowPermissionSheet } from '../../lib/pushPrompt'
import { startedSessionRoute } from '../../lib/startedSession'
import { showToast } from '../../lib/toast'
import { gateRoute } from '../../navigation/gate'
import type { AppScreenProps } from '../../navigation/types'
import { signupTrialLine } from '../Onboarding/signupTrialCopy'

/**
 * "When's your first workout?" — the last step of a first onboarding, and the
 * place the dashboard sends someone who has not trained yet. Three answers:
 * now (Start Now), a day and an hour (the phone reminds them), or later.
 */
export function FirstWorkoutScreen({ navigation }: AppScreenProps<'FirstWorkout'>) {
  const { colors } = useTheme()
  const { user } = useAuth()
  const { has } = useEntitlements()
  const insets = useSafeAreaInsets()
  const now = useNow()
  const firstWorkout = useFirstWorkout(user?.id)
  const { data: programs, isLoading: programsLoading } = usePrograms()
  const startSession = useStartSession()

  // Straight from onboarding there is nothing to go back to; from the dashboard there is.
  const [isReopened] = useState(() => navigation.canGoBack())
  const [initial] = useState(() => pickedFrom(firstWorkout?.plannedAt ?? null, new Date()))
  const [dayOffset, setDayOffset] = useState(initial?.dayOffset ?? 0)
  const [hour, setHour] = useState<number | null>(initial?.hour ?? null)
  const [isSaving, setIsSaving] = useState(false)
  const [sheetVisible, setSheetVisible] = useState(false)

  useEffect(() => {
    void markFirstWorkoutAsked()
  }, [])

  // What is still open changes while the screen is: late in the evening today
  // goes, and an hour picked too long ago is no longer picked.
  const days = dayOptions(now)
  const day = days.some((d) => d.offset === dayOffset) ? dayOffset : days[0].offset
  const at = hour !== null && hourOptions(now, day).includes(hour) ? workoutTimeOn(now, day, hour).getTime() : null

  const workout = useMemo(() => nextWorkoutOf(programs), [programs])
  const exercises = workout?.exercises ?? []
  const trialLine = signupTrialLine(user?.subscription)

  function leave() {
    if (navigation.canGoBack()) navigation.goBack()
    else navigation.replace(gateRoute(has(Entitlement.AppAccess)))
  }

  async function startNow() {
    if (!workout) return
    try {
      const route = startedSessionRoute(await startSession.mutateAsync(workout.id))
      // Closing the workout lands on the dashboard, not on this question again.
      if (route) navigation.reset({ index: 1, routes: [{ name: 'Tabs' }, route] })
    } catch (e) {
      console.error('Failed to start the first workout', e)
      showToast("Couldn't start the workout. Check your connection and try again.", 'error')
    }
  }

  async function remind() {
    if (at === null || isSaving) return
    setIsSaving(true)
    const reminded = await planFirstWorkout(at, workout?.name ?? null)
    showToast(plannedMessage(at, reminded, new Date()), reminded ? 'success' : 'info')
    leave()
  }

  async function decideLater() {
    // Setting a reminder asks for notifications by itself. Whoever skips it is
    // asked here, once, behind the explainer (0012 M3, cadence per 0013 R10–R12).
    if (!isReopened && (await isPermissionSheetDue())) setSheetVisible(true)
    else leave()
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.bgBase }]}>
      <NotificationPermissionSheet
        visible={sheetVisible}
        onClose={() => {
          setSheetVisible(false)
          leave()
        }}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!isReopened && <SectionLabel color={colors.primary}>Your plan is ready</SectionLabel>}
        <Text style={[styles.headline, { color: colors.textPrimary }]}>When's your first workout?</Text>
        <Text style={[styles.subhead, { color: colors.textSecondary }]}>
          {[trialLine, `Pick a time and we'll remind you ${REMIND_BEFORE_MINUTES} minutes before.`].filter(Boolean).join(' ')}
        </Text>

        {programsLoading ? (
          <SkeletonBox height={WORKOUT_CARD_HEIGHT} style={styles.card} />
        ) : workout ? (
          <Card style={[styles.card, styles.workout]}>
            <View style={styles.workoutText}>
              <Text numberOfLines={1} style={[styles.workoutName, { color: colors.textPrimary }]}>{workout.name}</Text>
              <Text numberOfLines={1} style={[styles.workoutMeta, { color: colors.textSecondary }]}>
                {workoutMetaLine(exercises.length, estimateWorkoutDuration(exercises))}
              </Text>
            </View>
            <Button label="Start Now" variant="secondary" size="sm" loading={startSession.isPending} disabled={isSaving} onPress={startNow} style={styles.startNow} />
          </Card>
        ) : null}

        <DayTimePicker now={now} dayOffset={day} hour={at === null ? null : hour} onChangeDay={setDayOffset} onChangeHour={setHour} />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Button label={remindMeLabel(at, now)} disabled={at === null || startSession.isPending} loading={isSaving} onPress={remind} />
        <Button label={isReopened ? 'Back' : 'Decide Later'} variant="ghost" size="sm" disabled={isSaving || startSession.isPending} onPress={decideLater} />
      </View>
    </SafeAreaView>
  )
}

async function isPermissionSheetDue(): Promise<boolean> {
  try {
    const [status, lastShownAt] = await Promise.all([getPermissionStatus(), readPushPromptLastShownAt()])
    return shouldShowPermissionSheet(status, lastShownAt, Date.now())
  } catch {
    return false
  }
}

/** The workout card at rest: its two lines, or the button beside them, inside the card's padding. */
const WORKOUT_CARD_HEIGHT = 80

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: SCREEN.paddingX, paddingTop: SCREEN.paddingBottom, paddingBottom: 16 },
  headline: { fontSize: 28, fontWeight: '800', lineHeight: 34 },
  subhead: { fontSize: 15, marginTop: 8, marginBottom: 20, lineHeight: 21 },

  card: { marginBottom: SECTION_GAP },
  workout: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  workoutText: { flex: 1, minWidth: 0 },
  workoutName: { fontSize: 16, fontWeight: '700' },
  workoutMeta: { fontSize: 13, marginTop: 2 },
  startNow: { alignSelf: 'center' },

  footer: { paddingHorizontal: SCREEN.paddingX, paddingTop: 8, gap: 4 },
})
