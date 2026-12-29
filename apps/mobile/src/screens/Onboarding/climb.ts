import type { FitnessGoal, UnitSystem } from '@fit-nation/shared'
import { planWeeks } from '../../lib/planShape'

/**
 * The weight that climbs while the plan is made: one bar for every week, an
 * example lift that stays where it is until it is time to go heavier. The same
 * thing the app does later, at the steps it really uses (2.5 kg, 5 lbs).
 */
export const EXAMPLE = {
  exercise: 'Bench Press',
  metric: { from: 60, step: 2.5 },
  imperial: { from: 135, step: 5 },
} as const

/** How many times the weight has gone up by each week. */
const LEVELS: Record<number, readonly number[]> = {
  6: [0, 0, 1, 1, 1, 2],
  8: [0, 0, 1, 1, 1, 2, 2, 3],
}

/** Milliseconds before the first week, and how long each week is looked at. */
const PACE = { start: 320, first: 420, same: 330, heavier: 1000, last: 1400 } as const

export interface ClimbWeek {
  week: number
  weight: number
  /** The week the weight goes up: the orange bar, the "+2.5" and "Ready to go heavier". */
  goesUp: boolean
  /** Height of the bar, as a share of the drawing. */
  height: number
  /** When the bar rises, from the start of the climb. */
  at: number
}

export interface Climb {
  weeks: ClimbWeek[]
  step: number
  /** When the last week has been looked at. */
  duration: number
}

export function climb(goal: FitnessGoal | undefined, unit: UnitSystem): Climb {
  const { from, step } = EXAMPLE[unit]
  const levels = LEVELS[planWeeks(goal)]
  let at: number = PACE.start
  const weeks = levels.map((level, i): ClimbWeek => {
    const goesUp = i > 0 && level > levels[i - 1]
    const week = { week: i + 1, weight: from + level * step, goesUp, height: 0.17 + level * 0.18, at }
    at += i === levels.length - 1 ? PACE.last : goesUp ? PACE.heavier : i === 0 ? PACE.first : PACE.same
    return week
  })
  return { weeks, step, duration: at }
}

/** The one big line under it. */
export function climbLine(goal: FitnessGoal | undefined): string {
  const best = goal === 'fat_loss' || goal === 'general_fitness' ? 'fittest' : 'strongest'
  return `Get ready for your *${best} ${planWeeks(goal)} weeks.*`
}
