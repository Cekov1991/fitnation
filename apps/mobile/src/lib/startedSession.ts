/**
 * Where a workout that was just started opens: its preview while it has not
 * begun, the live workout once it has. Null when the answer holds no session.
 * `POST /workout-sessions/start` answers with the session itself or wrapped in
 * `{ session }`, so both are read here and nowhere else.
 */
export type StartedSessionRoute =
  | { name: 'WorkoutPreview'; params: { sessionId: string } }
  | { name: 'WorkoutSession'; params: { sessionId: string } }

export function startedSessionRoute(response: unknown): StartedSessionRoute | null {
  const data = (response as { data?: unknown } | null | undefined)?.data as
    | { session?: SessionLike | null; id?: number }
    | null
    | undefined
  const session = data?.session ?? (data as SessionLike | null | undefined)
  if (session?.id == null) return null
  return { name: session.performed_at ? 'WorkoutSession' : 'WorkoutPreview', params: { sessionId: String(session.id) } }
}

interface SessionLike {
  id?: number
  performed_at?: string | null
}
