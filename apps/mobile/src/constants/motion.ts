import { Easing } from 'react-native-reanimated'

/** Off at once, then a long slow end: for words and pictures that only have to come up, in the start. */
export const EASE = Easing.bezier(0.2, 0.8, 0.2, 1)

/** Soft at both ends, so that the eye can follow a thing from one place to the other. */
const GLIDE = Easing.bezier(0.25, 0.1, 0.25, 1)

/**
 * How things move, everywhere in the app. Nothing pops in and nothing jumps:
 * what appears slides in from somewhere and the rest makes room for it. Always
 * with `glide` (`lib/glide.ts`), which waits for a phone that is busy drawing.
 *
 * "Reduce motion" on the phone needs no rule of its own here: Reanimated ends
 * every timing at once then, so the thing is simply in its place.
 */
export const MOVE = {
  /** Something coming in, or the page making room: a menu, the rest timer, the next set. */
  in: { duration: 420, easing: GLIDE },
  /** The same going away again: quicker, nobody waits for it. */
  out: { duration: 260, easing: GLIDE },
  /** One thing fading over another: short, or two texts are read at once. */
  fade: { duration: 180, easing: GLIDE },
  /** A whole page, which has further to go. */
  page: { duration: 440, easing: GLIDE },
} as const

/** A second tap this soon was meant for what stood under the finger before it moved. */
export const DEAF_MS = 300
