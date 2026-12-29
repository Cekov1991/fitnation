import { useCallback, useEffect, useRef, useState } from 'react'
import { useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { MOVE } from '../constants/motion'
import { glide } from '../lib/glide'

/**
 * Something that slides in when it opens and out when it closes.
 *
 * `there` says whether to draw it: from the moment it opens until it is out
 * again. `at` is where it is, 0 = away and 1 = in its place; the component
 * turns that into a position. `ready` holds the way in back until there is
 * something to move, for example until its height is known.
 */
export function useInOut(open: boolean, ready = true) {
  const [there, setThere] = useState(open)
  const at = useSharedValue(open ? 1 : 0)
  const openRef = useRef(open)
  openRef.current = open

  // While drawing, not in an effect: it belongs to the same picture as whatever opened it.
  if (open && !there) setThere(true)

  const out = useCallback(() => {
    // Opened again on its way out: it stays.
    if (!openRef.current) setThere(false)
  }, [])

  const wasOpen = useRef(false)
  useEffect(() => {
    if (open) {
      wasOpen.current = true
      if (ready) at.value = glide(1, MOVE.in)
      return
    }
    if (!wasOpen.current) return
    wasOpen.current = false
    at.value = glide(0, MOVE.out, (finished) => {
      'worklet'
      if (finished) scheduleOnRN(out)
    })
  }, [open, ready, at, out])

  return { there, at }
}

/**
 * What it showed while it was open. It leaves with that, not with what the
 * screen's state has become since: a menu whose exercise is already cleared
 * would change its words on the way out.
 */
export function useKept<T>(open: boolean, value: T): T {
  const kept = useRef(value)
  if (open) kept.current = value
  return kept.current
}
