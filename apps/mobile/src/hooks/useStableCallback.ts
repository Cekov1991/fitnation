import { useCallback, useLayoutEffect, useRef } from 'react'

/**
 * A function that stays the same one for good and always runs the newest `fn`.
 * For a handler given to a memo() part: with a new function each time, that
 * part would be drawn again whenever the screen around it is.
 */
export function useStableCallback<Args extends unknown[], Result>(fn: (...args: Args) => Result): (...args: Args) => Result {
  const latest = useRef(fn)
  useLayoutEffect(() => {
    latest.current = fn
  })
  return useCallback((...args: Args) => latest.current(...args), [])
}
