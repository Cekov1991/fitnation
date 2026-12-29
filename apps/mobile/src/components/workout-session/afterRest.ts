import { buildSlots, formatWeight, isExerciseComplete } from '@fit-nation/shared'
import type { SessionExerciseDetail, SetLogResource, WeightUnit } from '@fit-nation/shared'

/**
 * What comes after a rest, in the words of the phone's "Rest over" alert
 * ("Next: …", spec 0013 R2): the next set with its numbers, and once an
 * exercise is done the name of the next one.
 */

/** A set's numbers: logged a moment ago, or still to come. */
interface SetNumbers {
  setNumber: number
  /** Null or 0: there is none to name, as with push-ups. */
  weight: number | null
  reps: number
}

/** "10 reps × 40 kg, set 3 of 4" */
export function setLabel({ setNumber, weight, reps }: SetNumbers, sets: number, unit: WeightUnit): string {
  const load = weight ? ` × ${formatWeight(weight)} ${unit}` : ''
  return `${reps} ${reps === 1 ? 'rep' : 'reps'}${load}, set ${setNumber} of ${sets}`
}

/**
 * The set after `logged`, with the numbers its card will open with: the same
 * read model, asked before the list has caught up with the tap. Null when that
 * was the exercise's last set.
 */
export function labelAfter(detail: SessionExerciseDetail, logged: SetNumbers, unit: WeightUnit): string | null {
  // The read model looks at nothing else in a log.
  const log = { set_number: logged.setNumber, weight: logged.weight ?? 0, reps: logged.reps } as SetLogResource
  const slots = buildSlots({ ...detail, logged_sets: [...detail.logged_sets, log] })
  const next = slots.find((slot) => slot.kind === 'pending')
  if (next?.kind !== 'pending') return null
  return setLabel({ setNumber: next.setNumber, ...next.prefill }, slots.length, unit)
}

/**
 * The exercise to go on with once the one at `current` is done: the next
 * unfinished one after it, else the first one skipped before it. Null when
 * nothing is left.
 */
export function nextExerciseName(exercises: SessionExerciseDetail[], current: number): string | null {
  const others = [...exercises.slice(current + 1), ...exercises.slice(0, current)]
  return others.find((detail) => !isExerciseComplete(detail))?.session_exercise.exercise?.name ?? null
}
