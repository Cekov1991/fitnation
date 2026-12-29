import type { ProgramResource, WorkoutTemplateResource } from '@fit-nation/shared'

/**
 * The next workout of the program someone is on, with its exercises, or null
 * when there is no active program or it is finished. `next_workout` names it;
 * the program's own templates always carry the exercises, so that copy wins.
 */
export function nextWorkoutOf(programs: readonly ProgramResource[] | undefined): WorkoutTemplateResource | null {
  const program = programs?.find((p) => p.is_active)
  const next = program?.next_workout
  if (!next) return null
  return program.workout_templates?.find((template) => template.id === next.id) ?? next
}
