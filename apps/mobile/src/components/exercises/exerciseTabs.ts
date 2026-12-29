/** The two faces of an exercise's page, in the library and during a workout. */
export const EXERCISE_TABS = [
  { id: 'guidance', label: 'Guidance' },
  { id: 'performance', label: 'Performance' },
] as const

export type ExerciseTab = (typeof EXERCISE_TABS)[number]['id']
