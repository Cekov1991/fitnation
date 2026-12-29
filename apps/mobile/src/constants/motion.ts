import { Easing } from 'react-native-reanimated'

/**
 * How things move, everywhere in the app. Nothing pops in and nothing jumps:
 * what appears slides in from somewhere and the rest makes room for it, fast
 * at first and then slowing down.
 *
 * "Reduce motion" on the phone needs no rule of its own here: Reanimated ends
 * every timing at once then, so the thing is simply in its place.
 */
export const EASE = Easing.bezier(0.2, 0.8, 0.2, 1)

export const MOVE = {
  /** Something coming in, or the page making room: a menu, the rest timer, the next set. */
  in: { duration: 340, easing: EASE },
  /** The same going away again: quicker, nobody waits for it. */
  out: { duration: 220, easing: EASE },
  /** One thing fading over another: short, or two texts are read at once. */
  fade: { duration: 160, easing: EASE },
  /** A whole page, which has further to go. */
  page: { duration: 380, easing: EASE },
} as const

/** A second tap this soon was meant for what stood under the finger before it moved. */
export const DEAF_MS = 300
