import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, BackHandler, Platform, ScrollView, StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { useFocusEffect } from '@react-navigation/native'
import { SCREEN } from '../../constants/layout'
import { tick } from '../../lib/haptics'
import { getPermissionStatus, grantPushPermission } from '../../lib/notifications'
import { markPushPromptShown } from '../../lib/pushPrompt'
import type { StartAnswers } from '../../screens/Onboarding/startAnswers'
import { choicesFor, replyTo, sentences, startSteps, withAnswer, type StartStep } from '../../screens/Onboarding/startQuestions'
import { AnswerPill, type Spot } from './AnswerPill'
import { ChatReply } from './ChatReply'
import { MOTION, SPIN, timeline } from './motion'
import { Rise } from './Rise'
import { Say } from './Say'
import { StartScene } from './StartScene'
import { START } from './tokens'
import { WeightPicker } from './WeightPicker'

const STORE_NAME = Platform.OS === 'ios' ? 'App Store' : 'Google Play'

interface StartChatProps {
  /** What is known already; every question is still asked. */
  initial: StartAnswers
  /** The step to open at: someone who has answered it all before is not asked again. */
  opensAt?: StartStep
  asksHeardFrom: boolean
  /** Every question has its answer. */
  onAnswered: (answers: StartAnswers) => void
  /** Back at the first question. Without it there is nowhere to go back to. */
  onLeave?: () => void
  /** For someone without an account: what stands under "Where should we save it?", after `delay`. */
  saveStep?: (delay: number) => ReactNode
}

/**
 * The start as a chat: one question at a time, one tap is the answer and the
 * way on. What it says and asks is in screens/Onboarding/startQuestions.ts.
 */
export function StartChat({ initial, opensAt = 'goal', asksHeardFrom, onAnswered, onLeave, saveStep }: StartChatProps) {
  const insets = useSafeAreaInsets()
  const [answers, setAnswers] = useState(initial)
  const [{ step, from }, show] = useState<{ step: StartStep; from: Spot | null }>({ step: opensAt, from: null })

  // Read once: a yes given here must not take its own question out of the list.
  const [asksPing, setAsksPing] = useState(true)
  useEffect(() => {
    void getPermissionStatus().then((status) => setAsksPing(status === 'undetermined'))
  }, [])

  const steps = startSteps({ asksPing, asksHeardFrom, asksToSave: !!saveStep })
  const index = steps.indexOf(step)
  const before: StartStep | undefined = steps[index - 1]
  const says = sentences(step, answers)
  const reply = before ? replyTo(before, answers, STORE_NAME) : null
  const time = timeline(reply !== null, says.length)

  const spoken = says.join(' ').replaceAll('*', '')
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(spoken)
  }, [spoken])

  function answered(next: StartAnswers, spot: Spot | null) {
    setAnswers(next)
    const following = steps[index + 1]
    if (following) show({ step: following, from: spot })
    if (!following || following === 'save') onAnswered(next)
  }

  // The phone's own question is open on top of ours.
  const isAsking = useRef(false)
  async function choose(value: string | number | boolean, spot: Spot | null) {
    if (step === 'save' || isAsking.current) return
    tick()
    let said = value
    if (step === 'ping') {
      isAsking.current = true
      if (value) said = await grantPushPermission()
      isAsking.current = false
      // Yes or no, the explainer sheet waits its week from here.
      void markPushPromptShown()
    }
    answered(withAnswer(step, said, answers), spot)
  }

  const back = before ? () => show({ step: before, from: null }) : onLeave
  const backRef = useRef(back)
  backRef.current = back
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!backRef.current) return false
        backRef.current()
        return true
      })
      return () => subscription.remove()
    }, []),
  )

  const options = choicesFor(step, STORE_NAME)
  return (
    <StartScene progress={(index + 1) / (steps.length + 1)} onBack={back}>
      {/* A new question is a new page: scrolled to its top, everything appearing again. */}
      <ScrollView
        key={step}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SCREEN.paddingBottom }]}
        showsVerticalScrollIndicator={false}
      >
        {reply !== null && <ChatReply text={reply} from={from} />}
        <Logo delay={time.logo} />
        {says.map((sentence, i) => (
          <Rise key={sentence} delay={time.says[i]} style={styles.say}>
            <Say>{sentence}</Say>
          </Rise>
        ))}

        {step === 'weight' ? (
          <Rise delay={time.answers} style={styles.bottom}>
            <WeightPicker
              weight={answers.weight}
              unit={answers.unit_system}
              onNext={(weight, unit_system, spot) => {
                tick()
                answered({ ...answers, weight, unit_system }, spot)
              }}
              onSkip={(unit_system, spot) => {
                tick()
                answered({ ...answers, weight: undefined, unit_system }, spot)
              }}
            />
          </Rise>
        ) : step === 'save' ? (
          saveStep?.(time.answers)
        ) : (
          <View style={step === 'days' ? styles.days : step === 'heard_from' ? styles.wrap : styles.column}>
            {options.map((option, i) => (
              <Rise key={option.label} delay={time.answers + i * time.betweenAnswers} style={step === 'days' && styles.day}>
                <AnswerPill
                  label={option.label}
                  spoken={step === 'days' ? `${option.label} ${option.value === 1 ? 'day' : 'days'}` : undefined}
                  round={step === 'days'}
                  onPress={(spot) => void choose(option.value, spot)}
                />
              </Rise>
            ))}
          </View>
        )}
      </ScrollView>
    </StartScene>
  )
}

/** The globe, turning into place while it "thinks". */
function Logo({ delay }: { delay: number }) {
  const still = useReducedMotion()
  const turned = useSharedValue(still ? 1 : 0)
  useEffect(() => {
    turned.value = withDelay(delay, withTiming(1, { duration: MOTION.spin, easing: SPIN }))
  }, [delay, turned])
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${(turned.value - 1) * 200}deg` }] }))
  return (
    <Rise delay={delay} style={styles.logo}>
      <Animated.View style={turn}>
        <Image source={require('../../../assets/logo.png')} style={styles.logoImage} contentFit="contain" />
      </Animated.View>
    </Rise>
  )
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: SCREEN.paddingX, paddingTop: 8 },
  logo: { alignSelf: 'flex-start', marginBottom: 12 },
  logoImage: { width: START.logo, height: START.logo },
  say: { marginBottom: 12 },
  bottom: { marginTop: 'auto', paddingTop: 8 },
  column: { alignItems: 'flex-end', gap: START.answer.gap, marginTop: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: START.answer.gap, marginTop: 10 },
  days: { flexDirection: 'row', justifyContent: 'flex-end', gap: START.day.gap, marginTop: 10 },
  day: { flex: 1, maxWidth: START.day.maxWidth },
})
