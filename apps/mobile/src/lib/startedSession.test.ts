import { describe, expect, it } from 'vitest'
import { startedSessionRoute } from './startedSession'

describe('startedSessionRoute', () => {
  it('opens a session that has not begun on its preview, a running one live', () => {
    expect(startedSessionRoute({ data: { id: 12, performed_at: null } })).toEqual({ name: 'WorkoutPreview', params: { sessionId: '12' } })
    expect(startedSessionRoute({ data: { id: 12, performed_at: '2026-12-23T17:00:00Z' } })).toEqual({
      name: 'WorkoutSession',
      params: { sessionId: '12' },
    })
  })

  it('reads the wrapped shape too', () => {
    expect(startedSessionRoute({ data: { session: { id: 12, performed_at: null } } })?.name).toBe('WorkoutPreview')
  })

  it('answers null when there is no session to open', () => {
    expect(startedSessionRoute(undefined)).toBeNull()
    expect(startedSessionRoute({ data: null })).toBeNull()
    expect(startedSessionRoute({ data: {} })).toBeNull()
  })
})
