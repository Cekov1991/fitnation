import { describe, expect, it, vi } from 'vitest'
import { startWorkout, type StartCalls } from './startWorkout'

const live = { data: { id: 7, performed_at: '2026-12-30T09:00:00Z' } }
const calls = (over: Partial<StartCalls> = {}) => ({
  start: vi.fn(async () => live as unknown),
  load: vi.fn(async () => ({ exercises: [{ logged_sets: [] }] }) as any),
  cancel: vi.fn(async () => undefined as unknown),
  ...over,
})

describe('a workout is asked for while its page is already open', () => {
  it('says where it opens', async () => {
    const api = calls()
    expect(await startWorkout(3, () => false, api)).toEqual({ name: 'WorkoutSession', params: { sessionId: '7' } })
    expect(api.start).toHaveBeenCalledWith(3)
    expect(api.cancel).not.toHaveBeenCalled()
  })

  it('is cancelled when the page was closed before the answer', async () => {
    let left = false
    const api = calls({ start: vi.fn(async () => ((left = true), live)) })
    expect(await startWorkout(3, () => left, api)).toBeNull()
    expect(api.cancel).toHaveBeenCalledWith(7)
  })

  it('stays when it turns out to be an earlier one with a set in it', async () => {
    let left = false
    const api = calls({
      start: vi.fn(async () => ((left = true), live)),
      load: vi.fn(async () => ({ exercises: [{ logged_sets: [] }, { logged_sets: [{ id: 1 }] }] }) as any),
    })
    expect(await startWorkout(3, () => left, api)).toBeNull()
    expect(api.cancel).not.toHaveBeenCalled()
  })

  it('the next start waits until the one left behind is gone', async () => {
    const order: string[] = []
    let left = false
    let gone = () => {}
    const first = startWorkout(3, () => left, calls({
      start: async () => ((left = true), live),
      cancel: () => new Promise<void>((resolve) => { gone = () => { order.push('gone'); resolve() } }),
    }))
    const second = startWorkout(4, () => false, calls({ start: async () => (order.push('next'), live) }))
    await new Promise((resolve) => setTimeout(resolve, 5))
    expect(order).toEqual([])
    gone()
    await Promise.all([first, second])
    expect(order).toEqual(['gone', 'next'])
  })

  it('a start that failed is told, and does not hold up the next one', async () => {
    await expect(startWorkout(3, () => false, calls({ start: async () => { throw new Error('no connection') } }))).rejects.toThrow()
    expect(await startWorkout(3, () => false, calls())).not.toBeNull()
  })

  it('nothing is asked for a page that is gone already', async () => {
    const api = calls()
    expect(await startWorkout(3, () => true, api)).toBeNull()
    expect(api.start).not.toHaveBeenCalled()
  })
})
