import { estimateWorkoutDuration } from '@fit-nation/shared'
import type { ProgramResource } from '@fit-nation/shared'
import { nextWorkoutOf } from './nextWorkout'
import { workoutMetaLine } from './programOverview'

export interface NextUp {
  name: string
  /** "5 exercises · 45 min" */
  meta: string
}

/**
 * What the end screen says comes next, or null when it has nothing true to
 * say: no program, a finished one, or a cache that still names the workout
 * just finished (the refetch is on its way).
 */
export function nextUp(programs: readonly ProgramResource[] | undefined, finishedWorkoutId: number | null | undefined): NextUp | null {
  const next = nextWorkoutOf(programs)
  if (!next || next.id === finishedWorkoutId) return null
  const exercises = next.exercises ?? []
  return { name: next.name, meta: workoutMetaLine(exercises.length, estimateWorkoutDuration(exercises)) }
}
