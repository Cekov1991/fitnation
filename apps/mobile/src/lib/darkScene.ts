// Whether a screen that is dark in both themes is in front. The status bar is
// set once, in RootNavigator, so it has to be told: its icons are light there
// on a phone in the light theme too.
import { useSyncExternalStore } from 'react'

let inFront = 0
const listeners = new Set<() => void>()

function add(change: 1 | -1) {
  inFront += change
  listeners.forEach((listener) => listener())
}

/** Call when the screen comes to the front; returns what to call when it leaves. */
export function enterDarkScene(): () => void {
  add(1)
  return () => add(-1)
}

export function useDarkScene(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    () => inFront > 0,
  )
}
