import type { PlanResource, SessionExerciseDetail, TemplateExercisePivot } from '../types/api';

/**
 * Starting weights.
 *
 * For an exercise someone has never trained, the server works a weight out from
 * their body weight, gender and experience. The apps suggest it and say that it
 * can be changed; from the next workout on the suggestion comes from what the
 * person lifted.
 *
 * Somebody who gave no body weight has no such number: the server sends 0. Their
 * first set opens without a weight, and the card asks for one.
 */

/**
 * The weight to suggest today, or null while there is nothing to base one on.
 *
 * The first time, a weight they lifted goes before the one worked out for them:
 * a deload week leaves sets behind, but no history. A 0 after that is one they
 * logged, so it stays.
 */
export function suggestedWeight({
  session_exercise: row,
  previous_sets,
}: Pick<SessionExerciseDetail, 'session_exercise' | 'previous_sets'>): number | null {
  if (row.progression_status !== 'no_history') return row.target_weight;
  return previous_sets?.length ? null : row.target_weight || null;
}

/**
 * The weight to show on a plan's exercise row, or null for none.
 *
 * In a plan the app made, the stored number is the first guess of the day it was
 * made. It never follows what the person lifts, the workout does not use it, and
 * a swap hands it on to the next exercise. In a plan somebody wrote, it is what
 * they typed.
 */
export function planRowWeight(
  pivot: Pick<TemplateExercisePivot, 'target_weight'> | null | undefined,
  plan: Pick<PlanResource, 'is_auto_generated'> | null | undefined
): number | null {
  if (plan?.is_auto_generated) return null;
  return pivot?.target_weight || null;
}

/**
 * What the set card says while there is no weight to suggest, in two lines: how
 * to pick the first one, and once a set is logged, that it can still be changed.
 */
export function firstWeightHelp(minReps: number, maxReps: number, started = false): string {
  const range = minReps === maxReps ? `${minReps}` : `${minReps}–${maxReps}`;
  return started
    ? `Go for a weight you can lift ${range} times.\nToo light or too heavy? Change it.`
    : `Pick a weight you can lift ${range} times.\nNot sure? Start light.`;
}
