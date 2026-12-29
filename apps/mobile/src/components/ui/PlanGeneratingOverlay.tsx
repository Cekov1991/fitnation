import { useEffect, useRef, useState } from 'react'
import { Animated, Modal, StyleSheet, Text, View } from 'react-native'
import { useNetInfo } from '@react-native-community/netinfo'
import { labelFor, withAlpha, TRAINING_DAYS_OPTIONS } from '@fit-nation/shared'
import { Check } from 'lucide-react-native'
import { useTheme } from '../../context/ThemeContext'
import { useButtonContentColor } from './Button'

const ROW_COUNT = 4

// The plan request is slow by nature (it writes twenty workouts), so a wait is
// not itself a fault. Past this, though, silence reads as a freeze — so the
// subtitle says the app is still working rather than leaving the list stalled.
const SLOW_AFTER_MS = 10_000

/**
 * 'building'  — the plan request is in flight.
 * 'done'      — every row ticked.
 */
export type PlanBuildStage = 'building' | 'done'

interface PlanBuildingContentProps {
  stage: PlanBuildStage
  title: string
  subtitle: string
  /** Named in the first row, so the list reads as this user's plan. */
  goalLabel: string
  daysPerWeek: number
  /** How long the plan will be (lib/planShape). */
  weeks: number
}

function PlanBuildingContent({ stage, title, subtitle, goalLabel, daysPerWeek, weeks }: PlanBuildingContentProps) {
  const { colors } = useTheme()
  const onTick = useButtonContentColor('primary')
  const netInfo = useNetInfo()

  const rows = [
    `Matching exercises to ${goalLabel}`,
    `Splitting ${labelFor(TRAINING_DAYS_OPTIONS, daysPerWeek)} across the week`,
    'Setting starting weights',
    `Scheduling ${weeks} weeks of progression`,
  ]

  // Only the ends of this list are real: the first row ticks when the request
  // starts, the last when it returns. The two in between are the one opaque
  // request, so they tick on a timer — capped below the final row so the list
  // never claims to be finished before the plan exists.
  const [done, setDone] = useState(0)
  useEffect(() => {
    if (stage === 'done') { setDone(ROW_COUNT); return }
    setDone(1)
    const timers = [
      setTimeout(() => setDone(2), 1100),
      setTimeout(() => setDone(3), 2400),
    ]
    return () => timers.forEach(clearTimeout)
  }, [stage])

  // Dropped connection mid-request: the request has not failed yet (it may
  // still be answered when the network returns), but the wait now has a cause
  // worth naming.
  const offline = netInfo.isConnected === false

  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (stage !== 'building') { setSlow(false); return }
    const t = setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    return () => clearTimeout(t)
  }, [stage])

  const notice = offline
    ? 'Waiting for a connection — this will carry on when you are back online.'
    : slow
      ? 'Still working — your connection looks slow.'
      : null

  const progress = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(progress, {
      toValue: done / ROW_COUNT,
      duration: 400,
      useNativeDriver: false,
    }).start()
  }, [done, progress])

  return (
    <View style={styles.body}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.subtitle, { color: notice ? colors.warning : colors.textSecondary }]}>
        {notice ?? subtitle}
      </Text>

      <View style={styles.rows}>
        {rows.map((row, i) => {
          const isDone = i < done
          const isActive = i === done
          return (
            <View key={row} style={styles.row}>
              <View
                style={[
                  styles.tick,
                  isDone
                    ? { backgroundColor: colors.primary, borderColor: colors.primary }
                    : { borderColor: isActive ? colors.primary : withAlpha(colors.textPrimary, 0.25) },
                ]}
              >
                {isDone && <Check size={13} color={onTick} strokeWidth={3} />}
              </View>
              <Text style={[styles.rowText, { color: isDone || isActive ? colors.textPrimary : colors.textSecondary }]}>
                {row}
              </Text>
            </View>
          )
        })}
      </View>

      <View style={[styles.track, { backgroundColor: withAlpha(colors.textPrimary, 0.15) }]}>
        <Animated.View
          style={[
            styles.fill,
            {
              backgroundColor: colors.primary,
              width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
            },
          ]}
        />
      </View>
    </View>
  )
}

interface PlanGeneratingOverlayProps extends PlanBuildingContentProps {
  visible: boolean
}

/** The dashboard's plan refresh: a page of its own while the plan is built (a first plan has the climbing weight, start/ClimbScene). */
export function PlanGeneratingOverlay({ visible, ...contentProps }: PlanGeneratingOverlayProps) {
  const { colors } = useTheme()
  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent>
      <View style={[styles.screen, { backgroundColor: colors.bgBase }]}>
        <PlanBuildingContent {...contentProps} />
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 48 },
  title: { fontSize: 28, fontWeight: '800', lineHeight: 34 },
  subtitle: { fontSize: 15, marginTop: 8, marginBottom: 24, lineHeight: 21 },
  rows: { gap: 18, marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  tick: { width: 26, height: 26, borderRadius: 999, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, minWidth: 0, fontSize: 16, fontWeight: '600' },
  track: { height: 4, borderRadius: 999, marginTop: 36, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 999 },
})
