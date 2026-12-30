import type { ExerciseResource, SessionExerciseDetail, TemplateExercise } from '@fit-nation/shared'

/**
 * An exercise that was just added, while the server still has to say so. It is
 * in the list at once, with a number of its own below zero; everything that
 * needs the server's number (moving, swapping, removing it) waits until then.
 */
export const isComing = (rowId: number): boolean => rowId < 0

/** Whether one is still on its way in this list, of a workout in a plan or of a running one. */
export const hasComing = (list: { exercises?: unknown } | undefined): boolean =>
  ((list?.exercises ?? []) as (TemplateExercise | SessionExerciseDetail)[]).some((row) =>
    isComing('pivot' in row ? row.pivot.id : row.session_exercise.id)
  )

let last = 0
export const nextComingId = (): number => --last

/** The number a row came with, by the one the server gave it. */
const cameAs = new Map<string, number>()

/**
 * What a list tells a row by. It stays the same when the server's number comes,
 * or the row would leave the list and come in again.
 */
export const rowKey = (kind: 'template' | 'session', rowId: number): string =>
  `${kind}:${cameAs.get(`${kind}:${rowId}`) ?? rowId}`

/** What the server adds when it isn't told otherwise. */
const TARGETS = { target_sets: 3, min_target_reps: 8, max_target_reps: 12 } as const

type WithTemplateRows = { exercises: TemplateExercise[] | null }
type WithSessionRows = { exercises: SessionExerciseDetail[] }

export function withComingInTemplate<T extends WithTemplateRows>(template: T, comingId: number, exercise: ExerciseResource): T {
  const rows = template.exercises ?? []
  const row = {
    ...exercise,
    pivot: { id: comingId, order: rows.length, ...TARGETS, target_weight: null },
  } as unknown as TemplateExercise
  return { ...template, exercises: [...rows, row] }
}

/**
 * The server's row in place of ours, and nothing else: with two on their way
 * the answers can come in any order, and an older list would take out the other.
 */
function settle<R>(rows: R[], idOf: (row: R) => number, comingId: number, added: R | undefined, taken: (row: R) => R): R[] {
  const isThere = added !== undefined && rows.some((row) => idOf(row) === idOf(added))
  if (added === undefined || isThere) return rows.filter((row) => idOf(row) !== comingId)
  if (!rows.some((row) => idOf(row) === comingId)) return [...rows, added]
  return rows.map((row) => (idOf(row) === comingId ? taken(row) : row))
}

export function settleInTemplate<T extends WithTemplateRows>(
  template: T | undefined,
  comingId: number,
  answer: T,
  exerciseId: number,
  known: ReadonlySet<number>
): T {
  const added = (answer.exercises ?? [])
    .filter((row) => row.id === exerciseId && !known.has(row.pivot.id) && !cameAs.has(`template:${row.pivot.id}`))
    .sort((one, other) => one.pivot.id - other.pivot.id)[0]
  if (added) cameAs.set(`template:${added.pivot.id}`, comingId)
  if (!template) return answer
  return { ...template, exercises: settle(template.exercises ?? [], (row) => row.pivot.id, comingId, added, () => added!) }
}

export function withComingInSession<T extends WithSessionRows>(session: T, comingId: number, exercise: ExerciseResource): T {
  const row = {
    session_exercise: { id: comingId, exercise_id: exercise.id, exercise, order: session.exercises.length, ...TARGETS },
    logged_sets: [],
    previous_sets: [],
    best_set: null,
    is_completed: false,
  } as unknown as SessionExerciseDetail
  return { ...session, exercises: [...session.exercises, row] }
}

export function settleInSession<T extends WithSessionRows>(
  session: T,
  comingId: number,
  added: SessionExerciseDetail['session_exercise']
): T {
  cameAs.set(`session:${added.id}`, comingId)
  const fresh = { session_exercise: added, logged_sets: [], previous_sets: [], best_set: null, is_completed: false } as unknown as SessionExerciseDetail
  return {
    ...session,
    exercises: settle(session.exercises, (row) => row.session_exercise.id, comingId, fresh, (row) => ({ ...row, session_exercise: added })),
  }
}

export const withoutTemplateRow = <T extends WithTemplateRows>(template: T, rowId: number): T => ({
  ...template,
  exercises: (template.exercises ?? []).filter((row) => row.pivot.id !== rowId),
})

export const withoutSessionRow = <T extends WithSessionRows>(session: T, rowId: number): T => ({
  ...session,
  exercises: session.exercises.filter((row) => row.session_exercise.id !== rowId),
})
