import type { SessionExerciseDetail } from '@fit-nation/shared'
import { startedSessionRoute, type StartedSessionRoute } from './startedSession'

export interface StartCalls {
  start: (templateId?: number) => Promise<unknown>
  load: (sessionId: number) => Promise<{ exercises?: Pick<SessionExerciseDetail, 'logged_sets'>[] | null }>
  cancel: (sessionId: number) => Promise<unknown>
}

/** A start waits this long at most for one that was left behind just before it. */
const LONGEST_WAIT_MS = 5000

let tidying: Promise<unknown> = Promise.resolve()

/** A workout that is being cancelled is still today's open one: a start before the answer would get it back. */
export function nextStartWaitsFor<T>(cancelling: Promise<T>): Promise<T> {
  tidying = Promise.all([tidying, cancelling.catch(() => {})])
  return cancelling
}

/**
 * Asks the server for a workout while its page is already on the screen, so
 * someone can have closed that page before the answer comes. The workout is
 * then cancelled, or it would come back at the next start in place of the one
 * that was tapped. The server hands out today's open workout if there is one:
 * with a set logged in it, it stays.
 *
 * Null when there is nothing to open.
 */
export async function startWorkout(
  templateId: number | undefined,
  isLeft: () => boolean,
  calls: StartCalls
): Promise<StartedSessionRoute | null> {
  const before = tidying
  const answer = (async () => {
    await Promise.race([before, new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT_MS))])
    if (isLeft()) return null
    const route = startedSessionRoute(await calls.start(templateId))
    if (!route || !isLeft()) return route
    const sessionId = Number(route.params.sessionId)
    const { exercises } = await calls.load(sessionId)
    if (!exercises?.some((exercise) => exercise.logged_sets.length > 0)) await calls.cancel(sessionId)
    return null
  })()
  tidying = answer.catch(() => {})
  return answer
}
