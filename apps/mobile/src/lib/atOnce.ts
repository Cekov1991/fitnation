import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { stopComing } from './comingExercise'
import { takeBack } from './takeBack'
import { showToast } from './toast'

/** What one list or page on the phone turns into. Nothing happens where it isn't loaded. */
export interface Change {
  key: QueryKey
  to: (data: any) => any
}

export const change = <T>(key: QueryKey, to: (data: T) => T): Change => ({ key, to })

export interface AtOnce<Answer> {
  changes: Change[]
  /** Tells the server. */
  ask: () => Promise<Answer>
  /** What the answer adds, for something that gets its number from the server. */
  settle?: (answer: Answer) => Change[]
  /** What the server is asked for again afterwards: it has the last word. */
  refetch: QueryKey[]
  /** Said when it didn't work and the change is gone again. */
  failed: string
  /** The change waits this long, for a page that is closing over it. The server is told right away. */
  after?: number
}

const onTheirWay: QueryKey[] = []
const owed: QueryKey[] = []

const covers = (wide: QueryKey, key: QueryKey) => wide.every((part, i) => part === key[i])
const isBusy = (key: QueryKey) => onTheirWay.some((other) => covers(key, other) || covers(other, key))

/**
 * Makes a change the phone already knows the result of: it is on the screen
 * with the tap, while the server is told. If that fails, this change goes away
 * again, and only this one, and a message says so.
 *
 * With more than one on its way the lists are asked for after the last: sooner,
 * the server's list wouldn't have the others yet and would take them out.
 */
export async function atOnce<Answer>(
  queryClient: QueryClient,
  { changes, ask, settle, refetch, failed, after = 0 }: AtOnce<Answer>
): Promise<boolean> {
  const keys = changes.map(({ key }) => key)
  onTheirWay.push(...keys)
  const asked = ask()
  // Looked at below; until then it is not an error nobody caught.
  asked.catch(() => {})

  if (after > 0) await new Promise((resolve) => setTimeout(resolve, after))
  // An answer on its way knows nothing of the change, and would undo it.
  const loading = changes.filter(({ key }) => {
    const state = queryClient.getQueryState(key)
    return state?.data !== undefined && state.fetchStatus !== 'idle'
  })
  // Only then a wait: otherwise the change is there before the tap's own drawing.
  if (loading.length > 0) await Promise.all(loading.map(({ key }) => queryClient.cancelQueries({ queryKey: key, exact: true })))

  const make = ({ key, to }: Change) => queryClient.setQueryData(key, (data: unknown) => (data === undefined ? undefined : to(data)))
  const before = keys.map((key) => queryClient.getQueryData(key))
  changes.forEach(make)
  const now = keys.map((key) => queryClient.getQueryData(key))

  const answer = await asked.then(
    (value) => ({ value }),
    (error) => {
      console.error(failed, error)
      return null
    }
  )
  if (answer) settle?.(answer.value).forEach(make)
  else {
    keys.forEach((key, i) => make({ key, to: (data) => takeBack(data, before[i], now[i]) }))
    showToast(failed, 'error')
  }

  keys.forEach((key) => onTheirWay.splice(onTheirWay.indexOf(key), 1))
  owed.push(...refetch.filter((key) => !owed.some((other) => covers(other, key))))
  const due = owed.filter((key) => !isBusy(key))
  owed.splice(0, owed.length, ...owed.filter(isBusy))
  await Promise.all(due.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
  // Also when that didn't get through: nothing may stay locked.
  keys.filter((key) => !isBusy(key)).forEach((key) => make({ key, to: stopComing }))
  return answer !== null
}
