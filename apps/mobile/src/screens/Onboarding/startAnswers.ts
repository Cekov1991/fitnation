import type { UnitSystem, UpdateProfileInput, UserProfileResource } from '@fit-nation/shared'

/** What the start chat has been told so far. A skipped body weight is simply not there. */
export type StartAnswers = Pick<
  UpdateProfileInput,
  | 'name'
  | 'fitness_goal'
  | 'training_experience'
  | 'split_focus'
  | 'training_days_per_week'
  | 'workout_duration_minutes'
  | 'weight'
  | 'gender'
  | 'heard_from'
> & {
  unit_system: UnitSystem
  /** Said yes to notifications, and the phone agreed. */
  ping?: boolean
}

/** The server builds no plan without these four. */
export function hasPlanAnswers(a: StartAnswers): boolean {
  return !!a.fitness_goal && !!a.training_experience && !!a.training_days_per_week && !!a.workout_duration_minutes
}

/**
 * What an account already says, with what was answered on this phone on top. The
 * body weight goes with the unit it was given in: a stored one is dropped when
 * the phone's answers are in the other unit (the client converts nothing).
 */
export function mergeAnswers(
  profile: UserProfileResource | null | undefined,
  onPhone: StartAnswers | null,
  defaultUnit: UnitSystem,
): StartAnswers {
  const unit_system = onPhone?.unit_system ?? profile?.unit_system ?? defaultUnit
  const stored: StartAnswers = { unit_system }
  if (profile) {
    stored.fitness_goal = profile.fitness_goal ?? undefined
    stored.training_experience = profile.training_experience ?? undefined
    stored.split_focus = profile.split_focus ?? undefined
    stored.training_days_per_week = profile.training_days_per_week ?? undefined
    stored.workout_duration_minutes = profile.workout_duration_minutes ?? undefined
    stored.gender = profile.gender ?? undefined
    if (profile.unit_system === unit_system) stored.weight = profile.weight ?? undefined
  }
  return { ...stored, ...onPhone }
}

/** For `PUT /profile`: every answer the server keeps, an empty name left out so it keeps the one it has. */
export function profilePayload({ ping: _, name, ...answers }: StartAnswers): UpdateProfileInput {
  return { ...answers, name: name?.trim() || undefined }
}
