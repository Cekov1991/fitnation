import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { atOnce, change } from './atOnce'
import { showToast } from './toast'

vi.mock('./toast', () => ({ showToast: vi.fn() }))

const KEY = ['list']
type Rows = { id: number }[]
const without = (id: number) => change<Rows>(KEY, (rows) => rows.filter((row) => row.id !== id))

function later() {
  let yes!: (value?: unknown) => void
  let no!: (error: Error) => void
  const promise = new Promise<unknown>((resolve, reject) => ((yes = resolve), (no = reject)))
  return { promise, yes, no }
}

describe('a change that is there with the tap', () => {
  let client: QueryClient
  let onServer: Rows
  const load = vi.fn(async () => onServer)
  const ids = () => client.getQueryData<Rows>(KEY)!.map((row) => row.id)

  beforeEach(async () => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    onServer = [{ id: 1 }, { id: 2 }, { id: 3 }]
    new QueryObserver(client, { queryKey: KEY, queryFn: load, staleTime: Infinity }).subscribe(() => {})
    await vi.waitFor(() => expect(ids()).toEqual([1, 2, 3]))
    load.mockClear()
  })

  it('shows before the server has said anything, in the same moment', async () => {
    const { promise, yes } = later()
    const done = atOnce(client, { changes: [without(2)], ask: () => promise, refetch: [KEY], failed: 'no' })
    expect(ids()).toEqual([1, 3])
    onServer = [{ id: 1 }, { id: 3 }]
    yes()
    expect(await done).toBe(true)
    expect(load).toHaveBeenCalledTimes(1)
    expect(showToast).not.toHaveBeenCalled()
  })

  it('goes away again with a message when the server says no', async () => {
    const done = atOnce(client, { changes: [without(2)], ask: () => Promise.reject(new Error('500')), refetch: [KEY], failed: "Couldn't" })
    expect(ids()).toEqual([1, 3])
    expect(await done).toBe(false)
    expect(ids()).toEqual([1, 2, 3])
    expect(showToast).toHaveBeenCalledWith("Couldn't", 'error')
  })

  it('goes away again without a connection too, when the list cannot be loaded', async () => {
    load.mockRejectedValue(new Error('offline'))
    await atOnce(client, { changes: [without(2)], ask: () => Promise.reject(new Error('offline')), refetch: [KEY], failed: 'no' })
    expect(ids()).toEqual([1, 2, 3])
    load.mockImplementation(async () => onServer)
  })

  it('asks for the list once, after the last of two: in between it would bring the second row back', async () => {
    const [first, second] = [later(), later()]
    const one = atOnce(client, { changes: [without(1)], ask: () => first.promise, refetch: [KEY], failed: 'no' })
    const two = atOnce(client, { changes: [without(2)], ask: () => second.promise, refetch: [KEY], failed: 'no' })
    first.yes()
    await one
    expect(load).not.toHaveBeenCalled()
    expect(ids()).toEqual([3])
    onServer = [{ id: 3 }]
    second.yes()
    await two
    expect(load).toHaveBeenCalledTimes(1)
    expect(ids()).toEqual([3])
  })

  it('leaves a list alone that is not on the phone', async () => {
    await atOnce(client, { changes: [change(['other'], () => 'made up')], ask: async () => {}, refetch: [], failed: 'no' })
    expect(client.getQueryData(['other'])).toBeUndefined()
  })

  it('takes the mark off a new exercise even when the workout cannot be loaded', async () => {
    const workout = ['workout']
    client.setQueryData(workout, { exercises: [] as object[] })
    const add = change<{ exercises: object[] }>(workout, (one) => ({ exercises: [...one.exercises, { id: 7, isComing: true }] }))
    const done = atOnce(client, { changes: [add], ask: async () => {}, refetch: [workout], failed: 'no' })
    expect(client.getQueryData(workout)).toEqual({ exercises: [{ id: 7, isComing: true }] })
    await done
    expect(client.getQueryData(workout)).toEqual({ exercises: [{ id: 7 }] })
  })
})
