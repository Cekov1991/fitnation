import type { ProgramResource } from '@fit-nation/shared'
import { isWorkoutCompleted } from './programOverview'

export interface PlanWeek {
  done: number
  total: number
  /** "Week 2: 1 of 3 done, 2 to go" */
  words: string
}

/**
 * The plan's own week of the workout just finished, as Home counts it: a week
 * is over when its workouts are done, not on Sunday. The finished one always
 * counts, because the cache may not have it yet. Null for a workout that is
 * in no program: there the calendar's week is the only one.
 */
export function planWeekOf(programs: readonly ProgramResource[] | undefined, finishedWorkoutId: number | null | undefined): PlanWeek | null {
  if (finishedWorkoutId == null) return null
  for (const program of programs ?? []) {
    const finished = program.workout_templates?.find((workout) => workout.id === finishedWorkoutId)
    if (!finished) continue
    const week = program.workout_templates!.filter((workout) => workout.week_number === finished.week_number)
    const done = week.filter((workout) => workout.id === finishedWorkoutId || isWorkoutCompleted(workout)).length
    const total = week.length
    const left = total - done
    return {
      done,
      total,
      words: `Week ${finished.week_number}: ${left === 0 ? `all ${total} done` : `${done} of ${total} done, ${left} to go`}`,
    }
  }
  return null
}
