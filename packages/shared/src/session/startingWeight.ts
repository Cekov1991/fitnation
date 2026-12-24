import type { PlanResource, TemplateExercisePivot, WorkoutSessionExerciseResource } from '../types/api';

/**
 * Starting weights: people choose their own.
 *
 * For an exercise someone has never trained, the server can only work a weight
 * out from their body weight, gender and experience. That number reads as
 * advice and can be far off either way, so neither app shows it. The first set
 * opens without a weight, and from the next workout on the server's target
 * comes from what the person lifted.
 *
 * The server still sends the number: versions up to 1.0.15 open the first set
 * on it, and would open on 0 without it.
 */

/**
 * The weight to suggest today, or null while there is nothing to base one on.
 * Keyed on `no_history` being there, so a row without a status keeps the target
 * it came with.
 */
export function suggestedWeight(
  row: Pick<WorkoutSessionExerciseResource, 'progression_status' | 'target_weight'>
): number | null {
  return row.progression_status === 'no_history' ? null : row.target_weight;
}

/**
 * The weight to show on a plan's exercise row, or null for none.
 *
 * In a plan the app made, the stored number is that same first guess. It never
 * follows what the person lifts, the workout does not use it, and a swap hands
 * it on to the next exercise. In a plan somebody wrote, it is what they typed.
 */
export function planRowWeight(
  pivot: Pick<TemplateExercisePivot, 'target_weight'> | null | undefined,
  plan: Pick<PlanResource, 'is_auto_generated'> | null | undefined
): number | null {
  if (plan?.is_auto_generated) return null;
  return pivot?.target_weight || null;
}

/** What the set card says while nobody has chosen a weight: a line each, where line breaks show. */
export function firstWeightHelp(minReps: number, maxReps: number): string {
  const range = minReps === maxReps ? `${minReps}` : `${minReps}–${maxReps}`;
  return `Pick a weight you can lift ${range} times.\nNot sure? Start light.`;
}
