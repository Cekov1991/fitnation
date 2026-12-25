import type { FitnessGoal, SplitFocus } from '@fit-nation/shared'

/**
 * What the plan will look like, known before the server has made it: enough to
 * say "3 days: Upper Body, Legs, Upper Body." while someone is still answering.
 *
 * A copy of the server's own numbers (WorkoutSplitSeeder and
 * WelcomePlanGenerationService). The plan page shows what really came back, so
 * a change there makes a sentence here out of date, never the plan.
 */
const U = 'Upper Body'
const L = 'Legs'
const P = 'Push'
const Q = 'Pull'
const F = 'Full Body'

/** The order of the days for a week of one to four; longer weeks are not said out loud. */
const DAYS: Record<SplitFocus, readonly (readonly string[])[]> = {
  balanced: [[F], ['Push & Legs', 'Pull & Legs'], [U, L, U], [P, L, Q, L]],
  upper_focus: [[U], [P, Q], [P, Q, L], [P, Q, U, L]],
  lower_focus: [[F], [L, F], [L, U, L], [L, U, L, L]],
}

export function planDays(focus: SplitFocus | undefined, days: number): readonly string[] {
  return DAYS[focus ?? 'balanced'][days - 1] ?? []
}

/** Weeks in a plan the server builds: fat loss is the short one. */
export function planWeeks(goal: FitnessGoal | null | undefined): number {
  return goal === 'fat_loss' ? 6 : 8
}
