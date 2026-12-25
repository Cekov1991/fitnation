import { HEARD_FROM_OPTIONS, WORKOUT_DURATION_OPTIONS, weightUnitLabel } from '@fit-nation/shared'
import type { FitnessGoal, Gender, HeardFrom, SplitFocus, TrainingExperience } from '@fit-nation/shared'
import type { StartAnswers } from './startAnswers'
import { planDays } from '../../lib/planShape'

/**
 * The chat a new person starts with: what it asks, in which order, and every
 * sentence it says. One tap answers a question and brings the next one, which
 * opens with a word about the answer before it.
 *
 * In a sentence, *stars* mark the key words, drawn in the brand colour.
 */
export type QuestionId = 'goal' | 'experience' | 'focus' | 'days' | 'minutes' | 'weight' | 'gender' | 'ping' | 'heard_from'
/** The questions, then "Where should we save it?" for someone without an account. */
export type StartStep = QuestionId | 'save'

export interface Choice<V = string | number | boolean> {
  value: V
  label: string
}

const choices = <V extends string>(labels: Record<V, string>): Choice<V>[] =>
  (Object.entries(labels) as [V, string][]).map(([value, label]) => ({ value, label }))

const GOALS: Record<FitnessGoal, string> = {
  muscle_gain: 'Build muscle',
  strength: 'Get stronger',
  fat_loss: 'Lose fat',
  general_fitness: 'Stay fit',
}
const EXPERIENCE: Record<TrainingExperience, string> = {
  beginner: 'Under a year',
  intermediate: '1 to 3 years',
  advanced: 'More than 3 years',
}
const FOCUS: Record<SplitFocus, string> = {
  balanced: 'Balanced',
  upper_focus: 'More upper body',
  lower_focus: 'More legs and glutes',
}
const GENDERS: Record<Gender, string> = { male: 'Male', female: 'Female', other: 'Other' }

const GOAL_HEARD: Record<FitnessGoal, string> = {
  muscle_gain: 'Muscle it is.',
  strength: 'Strength it is.',
  fat_loss: 'Fat loss it is.',
  general_fitness: 'Staying fit it is.',
}
const EXPERIENCE_HEARD: Record<TrainingExperience, string> = {
  beginner: 'Good to know. We start light and build up.',
  intermediate: 'Nice, you know the basics.',
  advanced: 'Respect. Your first weights will be heavier.',
}

export const goalName = (goal: FitnessGoal | undefined): string => (goal ? GOALS[goal] : '')

const countDays = (days: number) => `${days} ${days === 1 ? 'day' : 'days'}`

export interface StepOptions {
  /** The phone has not been asked about notifications yet. */
  asksPing: boolean
  /** Someone new, or an account the server still wants to hear it from. */
  asksHeardFrom: boolean
  /** Nobody is signed in: the answers need an account to be saved to. */
  asksToSave: boolean
}

export function startSteps({ asksPing, asksHeardFrom, asksToSave }: StepOptions): StartStep[] {
  return [
    'goal',
    'experience',
    'focus',
    'days',
    'minutes',
    'weight',
    'gender',
    ...(asksPing ? (['ping'] as const) : []),
    ...(asksHeardFrom ? (['heard_from'] as const) : []),
    ...(asksToSave ? (['save'] as const) : []),
  ]
}

/** What the chat says at a step, one sentence block each. */
export function sentences(step: StartStep, a: StartAnswers): string[] {
  switch (step) {
    case 'goal':
      return ['Hi! A few quick taps and your plan is ready.', 'What do you want to *train for*?']
    case 'experience':
      return [`${a.fitness_goal ? `${GOAL_HEARD[a.fitness_goal]} ` : ''}How long have you been *lifting*?`]
    case 'focus':
      return [...(a.training_experience ? [EXPERIENCE_HEARD[a.training_experience]] : []), 'Where do you want *more work*?']
    case 'days':
      return ['How many *days a week* can you train?']
    case 'minutes':
      return [...daysHeard(a), 'How long is *one workout*?']
    case 'weight':
      return ['How much do you *weigh*? It sets your first weights.']
    case 'gender':
      return a.weight === undefined
        ? ['No problem, you pick your own first weights. Are you *male or female*?']
        : ['Are you *male or female*? Your first weights depend on this too.']
    case 'ping':
      return ['Can we *ping you* when your rest is over, and if you miss a few days?']
    case 'heard_from':
      return [
        ...(a.ping === undefined ? [] : [a.ping ? 'Done.' : "No problem. It's in Profile if you change your mind."]),
        'Last question: where did you *hear about us*?',
      ]
    case 'save':
      return ['Thanks! Your plan is ready to build.', 'Where should we *save it*?']
  }
}

/** A short week is said back day by day; a long one would not fit a sentence. */
function daysHeard(a: StartAnswers): string[] {
  const days = a.training_days_per_week
  if (days === undefined) return []
  if (days >= 5) return [`${countDays(days)}. Strong week.`]
  return [`${countDays(days)}: ${planDays(a.split_focus, days).join(', ')}.`]
}

/** The answers to tap. The body weight has its own picker, saving its own buttons. */
export function choicesFor(step: StartStep, storeName: string): Choice[] {
  switch (step) {
    case 'goal':
      return choices(GOALS)
    case 'experience':
      return choices(EXPERIENCE)
    case 'focus':
      return choices(FOCUS)
    case 'days':
      return [1, 2, 3, 4, 5, 6, 7].map((value) => ({ value, label: String(value) }))
    case 'minutes':
      return WORKOUT_DURATION_OPTIONS.map(({ value, label }) => ({ value, label }))
    case 'gender':
      return choices(GENDERS)
    case 'ping':
      return [{ value: true, label: 'Yes, ping me' }, { value: false, label: 'Not now' }]
    case 'heard_from':
      // The store by the name it has on this phone.
      return HEARD_FROM_OPTIONS.map(({ value, label }) => ({ value, label: value === 'app_store' ? storeName : label }))
    case 'weight':
    case 'save':
      return []
  }
}

/** The answers with this step's one filled in. */
export function withAnswer(step: QuestionId, value: Choice['value'], a: StartAnswers): StartAnswers {
  switch (step) {
    case 'goal':
      return { ...a, fitness_goal: value as FitnessGoal }
    case 'experience':
      return { ...a, training_experience: value as TrainingExperience }
    case 'focus':
      return { ...a, split_focus: value as SplitFocus }
    case 'days':
      return { ...a, training_days_per_week: value as number }
    case 'minutes':
      return { ...a, workout_duration_minutes: value as number }
    case 'weight':
      return { ...a, weight: value as number }
    case 'gender':
      return { ...a, gender: value as Gender }
    case 'ping':
      return { ...a, ping: value as boolean }
    case 'heard_from':
      return { ...a, heard_from: value as HeardFrom }
  }
}

/** The person's side of the chat: their answer to a step, as they would say it. */
export function replyTo(step: StartStep, a: StartAnswers, storeName: string): string | null {
  const label = (value: Choice['value'] | undefined) => choicesFor(step, storeName).find((c) => c.value === value)?.label ?? null
  switch (step) {
    case 'goal':
      return label(a.fitness_goal)
    case 'experience':
      return label(a.training_experience)
    case 'focus':
      return label(a.split_focus)
    case 'days':
      return a.training_days_per_week === undefined ? null : `${countDays(a.training_days_per_week)} a week`
    case 'minutes':
      return label(a.workout_duration_minutes)
    case 'weight':
      return a.weight === undefined ? 'Skip' : `${a.weight} ${weightUnitLabel(a.unit_system)}`
    case 'gender':
      return label(a.gender)
    case 'ping':
      return label(a.ping)
    case 'heard_from':
      return label(a.heard_from)
    case 'save':
      return null
  }
}
