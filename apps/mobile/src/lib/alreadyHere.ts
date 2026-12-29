import type { ProgramResource, SessionExerciseDetail, WorkoutSessionResource, WorkoutTemplateResource } from '@fit-nation/shared'

type WithWorkouts = Pick<ProgramResource, 'id' | 'is_auto_generated' | 'workout_templates'>

/** The program, when a list that is already on the phone has all of it, its workouts included. */
export function programIn(programs: ProgramResource[] | undefined, programId: number): ProgramResource | undefined {
  return programs?.find((program) => program.id === programId && !!program.workout_templates)
}

/**
 * One workout out of the programs and plans that are already on the phone.
 * Inside its program it does not say whose it is, and its page has to know:
 * a program the app made shows no weights.
 */
export function workoutIn(lists: Array<WithWorkouts[] | undefined>, templateId: number): WorkoutTemplateResource | undefined {
  for (const owner of lists.flatMap((list) => list ?? [])) {
    const workout = owner.workout_templates?.find((one) => one.id === templateId && !!one.exercises)
    if (workout) return { ...workout, plan: workout.plan ?? (owner as unknown as WorkoutTemplateResource['plan']) }
  }
  return undefined
}

/**
 * A workout's exercises as its live page shows them before the server has
 * answered: names and photos, no numbers. None when another workout is still
 * open today, because the server hands out that one.
 */
export function openingExercises(
  workout: Pick<WorkoutTemplateResource, 'id' | 'exercises'> | undefined,
  today?: Pick<WorkoutSessionResource, 'performed_at' | 'completed_at' | 'workout_template_id'> | null
): SessionExerciseDetail[] {
  const isOpen = today?.performed_at != null && today.completed_at == null
  if (!workout?.exercises || (isOpen && today.workout_template_id !== workout.id)) return []
  return workout.exercises.map(
    ({ id, name, image, pivot }) =>
      ({
        session_exercise: { id: pivot.id, exercise_id: id, target_sets: pivot.target_sets, exercise: { id, name, image } },
        logged_sets: [],
      }) as unknown as SessionExerciseDetail
  )
}
