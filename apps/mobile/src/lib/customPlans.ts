import type { WorkoutTemplateResource } from '@fit-nation/shared'

/** A custom plan's workouts by weekday; those without a day come last, in the order the server gave them. */
export function byDayOfWeek(templates: WorkoutTemplateResource[] | null | undefined): WorkoutTemplateResource[] {
  const day = (template: WorkoutTemplateResource) => template.day_of_week ?? Infinity
  return [...(templates ?? [])].sort((a, b) => (day(a) === day(b) ? 0 : day(a) - day(b)))
}
