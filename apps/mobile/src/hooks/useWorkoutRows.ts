import { useMemo } from 'react'
import {
  patchSessionExercise,
  patchSetLog,
  queryKeys,
  removeSessionExercise,
  removeSet,
  removeSetLog,
  sessionsApi,
  templatesApi,
} from '@fit-nation/shared'
import type { PersistedSetLogId, UpdateSetInput, WorkoutTemplateResource } from '@fit-nation/shared'
import type { ExerciseTargets } from '../components/exercises/EditTargetsSheet'
import { change } from '../lib/atOnce'
import { useAtOnce } from './useAtOnce'

const TRY_AGAIN = 'Check your connection and try again.'

const inOrder = <R>(rows: R[], idOf: (row: R) => number, ids: number[]): R[] => {
  const place = new Map(ids.map((id, i) => [id, i]))
  // One the server doesn't know yet keeps its place at the end.
  return [...rows].sort((a, b) => (place.get(idOf(a)) ?? ids.length) - (place.get(idOf(b)) ?? ids.length))
}

/** Changes to the exercises of a workout in a plan. */
export function useTemplateRows(templateId: number) {
  const atOnce = useAtOnce()
  return useMemo(() => {
    const key = queryKeys.templates.detail(templateId)
    const refetch = [key, queryKeys.plans.all(), queryKeys.programs.all()]
    const rows = (to: (rows: NonNullable<WorkoutTemplateResource['exercises']>) => NonNullable<WorkoutTemplateResource['exercises']>) =>
      change<WorkoutTemplateResource>(key, (template) => ({ ...template, exercises: to(template.exercises ?? []) }))
    return {
      remove: (pivotId: number, name: string) =>
        atOnce({
          changes: [rows((all) => all.filter((row) => row.pivot.id !== pivotId))],
          ask: () => templatesApi.removeExercise(templateId, pivotId),
          refetch,
          failed: `Couldn't remove ${name}. ${TRY_AGAIN}`,
        }),
      /** The weight is left out where the workout works it out itself. */
      edit: (pivotId: number, name: string, { sets, minReps, maxReps, weight }: ExerciseTargets) => {
        const targets = { target_sets: sets, min_target_reps: minReps, max_target_reps: maxReps }
        return atOnce({
          changes: [
            rows((all) =>
              all.map((row) =>
                row.pivot.id === pivotId
                  ? { ...row, pivot: { ...row.pivot, ...targets, ...(weight !== undefined && { target_weight: weight }) } }
                  : row
              )
            ),
          ],
          ask: () => templatesApi.updateExercise(templateId, pivotId, { ...targets, ...(weight !== undefined && { target_weight: weight ?? 0 }) }),
          refetch,
          failed: `Couldn't change ${name}. ${TRY_AGAIN}`,
        })
      },
      reorder: (pivotIds: number[]) =>
        atOnce({
          changes: [rows((all) => inOrder(all, (row) => row.pivot.id, pivotIds))],
          ask: () => templatesApi.reorderExercises(templateId, pivotIds),
          refetch,
          failed: `Couldn't change the order. ${TRY_AGAIN}`,
        }),
    }
  }, [atOnce, templateId])
}

/** Changes to the exercises of a workout that is running, or was made to be started. */
export function useSessionRows(sessionId: number) {
  const atOnce = useAtOnce()
  return useMemo(() => {
    const key = queryKeys.sessions.detail(sessionId)
    const refetch = [key]
    return {
      remove: (rowId: number, name: string) =>
        atOnce({
          changes: [change(key, removeSessionExercise(rowId))],
          ask: () => sessionsApi.removeSessionExercise(sessionId, rowId),
          refetch,
          failed: `Couldn't remove ${name}. ${TRY_AGAIN}`,
        }),
      edit: (rowId: number, name: string, { sets, minReps, maxReps }: ExerciseTargets) => {
        const targets = { target_sets: sets, min_target_reps: minReps, max_target_reps: maxReps }
        return atOnce({
          changes: [change(key, patchSessionExercise(rowId, targets))],
          ask: () => sessionsApi.updateSessionExercise(sessionId, rowId, targets),
          refetch,
          failed: `Couldn't change ${name}. ${TRY_AGAIN}`,
        })
      },
      reorder: (rowIds: number[]) =>
        atOnce({
          changes: [
            change<{ exercises: { session_exercise: { id: number } }[] }>(key, (session) => ({
              ...session,
              exercises: inOrder(session.exercises, (row) => row.session_exercise.id, rowIds),
            })),
          ],
          ask: () => sessionsApi.reorderSessionExercises(sessionId, rowIds),
          refetch,
          failed: `Couldn't change the order. ${TRY_AGAIN}`,
        }),
    }
  }, [atOnce, sessionId])
}

/** Changes to the sets of one exercise in a running workout. Logging one is `useLogSet`, which works the same way. */
export function useSetRows(sessionId: number, { id: rowId, exercise_id: exerciseId }: { id: number; exercise_id: number }) {
  const atOnce = useAtOnce()
  return useMemo(() => {
    const key = queryKeys.sessions.detail(sessionId)
    const withHistory = [key, queryKeys.exercises.histories(exerciseId)]
    return {
      add: (targetSets: number) =>
        atOnce({
          changes: [change(key, patchSessionExercise(rowId, { target_sets: targetSets + 1 }))],
          ask: () => sessionsApi.updateSessionExercise(sessionId, rowId, { target_sets: targetSets + 1 }),
          refetch: [key],
          failed: `Couldn't add a set. ${TRY_AGAIN}`,
        }),
      edit: (setLogId: PersistedSetLogId, data: UpdateSetInput) =>
        atOnce({
          changes: [change(key, patchSetLog(setLogId, data))],
          ask: () => sessionsApi.updateSet(sessionId, setLogId, data),
          refetch: withHistory,
          failed: `Couldn't change the set. ${TRY_AGAIN}`,
        }),
      /** Null for a set that wasn't logged yet. For the server a logged one is two steps (`removeSet`), here it's one. */
      remove: (setLogId: PersistedSetLogId | null, targetSets: number) =>
        atOnce({
          changes: [
            ...(setLogId == null ? [] : [change(key, removeSetLog(setLogId))]),
            change(key, patchSessionExercise(rowId, { target_sets: targetSets - 1 })),
          ],
          ask: async () => {
            const outcome = await removeSet(
              {
                deleteSet: (vars) => sessionsApi.deleteSet(vars.sessionId, vars.setLogId),
                updateSessionExercise: (vars) => sessionsApi.updateSessionExercise(vars.sessionId, vars.exerciseId, vars.data),
                // `atOnce` asks for the workout again in any case.
                resyncSession: () => {},
              },
              { sessionId, sessionExerciseId: rowId, setLogId, targetSets }
            )
            if (!outcome.ok) throw outcome.error
          },
          refetch: withHistory,
          failed: `Couldn't remove the set. ${TRY_AGAIN}`,
        }),
    }
  }, [atOnce, sessionId, rowId, exerciseId])
}
