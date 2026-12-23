import type { ExerciseResource } from '@fit-nation/shared'

/**
 * What to offer when someone swaps an exercise: the ones that do its job, the
 * closest first, without the exercises the workout already has.
 */
export type SwapCandidate = Pick<
  ExerciseResource,
  'id' | 'muscle_groups' | 'movement_pattern' | 'angle' | 'target_region' | 'equipment_type'
>

/**
 * What each thing two exercises share is worth. The muscle counts more than
 * the movement: a push-up stands in for a bench press, a shoulder press does not.
 */
const CLOSENESS = { primaryMuscle: 8, movement: 4, angle: 2, region: 1 } as const

function muscleIds(exercise: SwapCandidate, primary: boolean): number[] {
  return (exercise.muscle_groups ?? []).filter((m) => !!m.is_primary === primary).map((m) => m.id)
}

function sameId(a: { id: number } | null | undefined, b: { id: number } | null | undefined): boolean {
  return a != null && b != null && a.id === b.id
}

export function closeness(candidate: SwapCandidate, outgoing: SwapCandidate): number {
  const muscles = muscleIds(outgoing, true)
  const sameMovement = sameId(candidate.movement_pattern, outgoing.movement_pattern)
  // A movement without angles (a leg curl) has the same "no angle" on both.
  const sameAngle = sameMovement && (candidate.angle?.id ?? null) === (outgoing.angle?.id ?? null)
  return (
    (muscleIds(candidate, true).some((id) => muscles.includes(id)) ? CLOSENESS.primaryMuscle : 0) +
    (sameMovement ? CLOSENESS.movement : 0) +
    (sameAngle ? CLOSENESS.angle : 0) +
    (sameId(candidate.target_region, outgoing.target_region) ? CLOSENESS.region : 0)
  )
}

/** The usual reason to swap is a station that is taken, so other equipment goes first among equals. */
function needsOtherEquipment(candidate: SwapCandidate, outgoing: SwapCandidate): boolean {
  return candidate.equipment_type?.id !== outgoing.equipment_type?.id
}

function sharedHelpers(candidate: SwapCandidate, outgoing: SwapCandidate): number {
  const helpers = muscleIds(outgoing, false)
  return muscleIds(candidate, false).filter((id) => helpers.includes(id)).length
}

/** `exercises` in order of closeness to `outgoing`; equals keep the order they came in. */
export function closestFirst<T extends SwapCandidate>(exercises: readonly T[], outgoing: SwapCandidate | null | undefined): T[] {
  if (!outgoing) return [...exercises]
  return [...exercises].sort(
    (a, b) =>
      closeness(b, outgoing) - closeness(a, outgoing) ||
      Number(needsOtherEquipment(b, outgoing)) - Number(needsOtherEquipment(a, outgoing)) ||
      sharedHelpers(b, outgoing) - sharedHelpers(a, outgoing),
  )
}

export interface SwapListInput<T> {
  exercises: readonly T[]
  outgoing: SwapCandidate | null | undefined
  /** Exercises already in the workout, the outgoing one included. */
  inWorkout: readonly number[]
  /** A typed search is answered in the order the server found it. */
  searching: boolean
}

export function swapCandidates<T extends SwapCandidate>({ exercises, outgoing, inWorkout, searching }: SwapListInput<T>): T[] {
  const others = exercises.filter((exercise) => !inWorkout.includes(exercise.id))
  return searching ? others : closestFirst(others, outgoing)
}
