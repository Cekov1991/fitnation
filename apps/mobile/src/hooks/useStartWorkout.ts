import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys, sessionsApi, useStartSession } from '@fit-nation/shared'
import { startedSessionRoute } from '../lib/startedSession'

/** On a slow connection the workout opens anyway, and loads there. */
const LONGEST_WAIT_MS = 1500

/**
 * Starts a workout and fetches it, all while the button still turns: the
 * page then slides in finished, instead of gray boxes that jump to a workout
 * halfway up. Used like `useStartSession`.
 */
export function useStartWorkout() {
  const queryClient = useQueryClient()
  const { mutateAsync: start } = useStartSession()

  return useMutation({
    mutationFn: async (templateId?: number) => {
      const response = await start(templateId)
      const sessionId = Number(startedSessionRoute(response)?.params.sessionId)
      if (sessionId) {
        const fetched = queryClient.prefetchQuery({
          queryKey: queryKeys.sessions.detail(sessionId),
          queryFn: async () => (await sessionsApi.getSession(sessionId)).data,
          retry: false,
        })
        await Promise.race([fetched, new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT_MS))])
      }
      return response
    },
  })
}
