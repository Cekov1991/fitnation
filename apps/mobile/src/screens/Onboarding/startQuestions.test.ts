import { describe, expect, it } from 'vitest'
import {
  FITNESS_GOAL_OPTIONS,
  HEARD_FROM_OPTIONS,
  SPLIT_FOCUS_OPTIONS,
  TRAINING_DAYS_OPTIONS,
  TRAINING_EXPERIENCE_OPTIONS,
  WORKOUT_DURATION_OPTIONS,
} from '@fit-nation/shared'
import type { StartAnswers } from './startAnswers'
import { choicesFor, goalName, replyTo, sentences, startSteps, withAnswer, type QuestionId, type StartStep } from './startQuestions'

const STORE = 'App Store'
const METRIC: StartAnswers = { unit_system: 'metric' }
const ALL = startSteps({ asksPing: true, asksHeardFrom: true, asksToSave: true })
const values = (step: StartStep) => choicesFor(step, STORE).map((c) => c.value)
const said = (step: StartStep, answers: Partial<StartAnswers> = {}) => sentences(step, { ...METRIC, ...answers }).join(' ')

describe('startSteps', () => {
  it('asks what the plan needs first, and for an account last', () => {
    expect(ALL).toEqual(['goal', 'experience', 'focus', 'days', 'minutes', 'weight', 'gender', 'ping', 'heard_from', 'save'])
  })

  it('leaves out what was asked before, or needs no asking', () => {
    const steps = startSteps({ asksPing: false, asksHeardFrom: false, asksToSave: false })
    expect(steps).toEqual(['goal', 'experience', 'focus', 'days', 'minutes', 'weight', 'gender'])
  })
})

describe('choicesFor', () => {
  // A value the profile page knows and the chat does not (or the other way
  // round) would be an answer nobody can give, or one the server refuses.
  it('offers every value the profile has, and no other', () => {
    const same = (step: StartStep, options: readonly { value: unknown }[]) =>
      expect([...values(step)].sort(), step).toEqual(options.map((o) => o.value).sort())
    same('goal', FITNESS_GOAL_OPTIONS)
    same('experience', TRAINING_EXPERIENCE_OPTIONS)
    same('focus', SPLIT_FOCUS_OPTIONS)
    same('days', TRAINING_DAYS_OPTIONS)
    same('minutes', WORKOUT_DURATION_OPTIONS)
    same('heard_from', HEARD_FROM_OPTIONS)
    expect(values('gender')).toEqual(['male', 'female', 'other'])
  })

  it('names the store the way this phone does', () => {
    const labels = (store: string) => choicesFor('heard_from', store).map((c) => c.label)
    expect(labels('Google Play')).toContain('Google Play')
    expect(labels('Google Play')).not.toContain('App Store')
    expect(labels('App Store')).toContain('App Store')
  })
})

describe('an answer', () => {
  it('is kept, and said back in the words that were tapped', () => {
    for (const step of ALL) {
      for (const { value, label } of choicesFor(step, STORE)) {
        const answered = withAnswer(step as QuestionId, value, METRIC)
        const reply = replyTo(step, answered, STORE)
        expect(reply, `${step} ${value}`).toBe(step === 'days' ? `${label} ${value === 1 ? 'day' : 'days'} a week` : label)
      }
    }
  })

  it('leaves the other answers alone', () => {
    const before: StartAnswers = { unit_system: 'imperial', fitness_goal: 'strength', weight: 180 }
    expect(withAnswer('days', 4, before)).toEqual({ ...before, training_days_per_week: 4 })
  })

  it('a body weight comes with its unit, and a skipped one says so', () => {
    expect(replyTo('weight', { ...METRIC, weight: 75 }, STORE)).toBe('75 kg')
    expect(replyTo('weight', { unit_system: 'imperial', weight: 165 }, STORE)).toBe('165 lbs')
    expect(replyTo('weight', METRIC, STORE)).toBe('Skip')
  })
})

describe('sentences', () => {
  it('open with a word about the answer before', () => {
    expect(said('experience', { fitness_goal: 'fat_loss' })).toBe('Fat loss it is. How long have you been *lifting*?')
    expect(said('focus', { training_experience: 'advanced' })).toMatch(/^Respect\. Your first weights will be heavier\. /)
    expect(said('minutes', { training_days_per_week: 3, split_focus: 'balanced' })).toBe(
      '3 days: Upper Body, Legs, Upper Body. How long is *one workout*?',
    )
    expect(said('minutes', { training_days_per_week: 1, split_focus: 'upper_focus' })).toMatch(/^1 day: Upper Body\. /)
    expect(said('minutes', { training_days_per_week: 6 })).toMatch(/^6 days\. Strong week\. /)
  })

  it('do not claim to set weights from a body weight that was skipped', () => {
    expect(said('gender', { weight: 80 })).toBe("What's your *gender*? It helps us get your first weights right.")
    expect(said('gender')).toBe("No problem, you pick your own first weights. What's your *gender*?")
  })

  it('say "Done." only when the phone will really ping', () => {
    expect(said('heard_from', { ping: true })).toMatch(/^Done\. /)
    expect(said('heard_from', { ping: false })).toMatch(/^No problem\. It's in Profile/)
    // Not asked this time: nothing to say about it.
    expect(said('heard_from')).toMatch(/^Last question/)
  })

  it('every step says something, with its key words marked in pairs', () => {
    for (const step of ALL) {
      const text = said(step)
      expect(text.length, step).toBeGreaterThan(10)
      expect(text.split('*').length, `${step}: ${text}`).toBe(3)
    }
  })
})

it('goalName is what the plan page calls the goal', () => {
  expect(goalName('muscle_gain')).toBe('Build muscle')
  expect(goalName(undefined)).toBe('')
})
