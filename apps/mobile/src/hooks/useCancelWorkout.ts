import { useCallback } from 'react'
import { queryKeys, sessionsApi } from '@fit-nation/shared'
import type { TodayWorkoutResponse } from '@fit-nation/shared'
import { change } from '../lib/atOnce'
import { nextStartWaitsFor } from '../lib/startWorkout'
import { useAtOnce } from './useAtOnce'

/**
 * Cancels a workout whose page closes with the tap. Home hears at once that
 * nothing is open today, or it would open the workout again; and the next start
 * waits for the server, which would otherwise hand out this one.
 */
export function useCancelWorkout() {
  const atOnce = useAtOnce()
  return useCallback(
    (sessionId: number) =>
      atOnce({
        changes: [
          change<TodayWorkoutResponse['data']>(queryKeys.sessions.today(), (today) =>
            today?.session?.id === sessionId ? { ...today, session: null } : today
          ),
        ],
        ask: () => nextStartWaitsFor(sessionsApi.cancelSession(sessionId)),
        refetch: [queryKeys.sessions.all(), queryKeys.programs.all()],
        failed: "Couldn't cancel the workout, so it's still open. Check your connection.",
      }),
    [atOnce]
  )
}
