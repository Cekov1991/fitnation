import type { SessionExerciseDetail } from '@fit-nation/shared'

/**
 * The sums behind the live session's movements, kept apart from the drawing
 * so they can be tested: which side an exercise comes in from, where a removal
 * lands, and how far the page scrolls to keep the next set in view.
 */

/** 1 = from the right, -1 = from the left, 0 = it doesn't slide. */
export type Side = -1 | 0 | 1

/**
 * The side the next exercise comes in from. A swapped one takes over its own
 * place, so nothing slides. After a removal the index can be the same as
 * before, and it's the following exercise that moved up into it.
 */
export function sideOf(before: { rowId: number; index: number }, now: { rowId: number; index: number }): Side {
  if (before.rowId === now.rowId) return 0
  return now.index < before.index ? -1 : 1
}

/**
 * This many exercises are drawn ahead. All seven of a workout made a logged set
 * start 45 ms later and the keyboard 80 ms (Redmi Note 12 Pro, 30 Dec 2026).
 */
export const AHEAD_MAX = 2

/**
 * The exercises to draw before they are opened, the likeliest first: where
 * Next Exercise leads, then the nearest on both sides. `next` is null on the
 * last one.
 */
export function aheadOf(count: number, index: number, next: number | null): number[] {
  const others = Array.from({ length: count }, (_, i) => i).filter((i) => i !== index && i !== next)
  others.sort((a, b) => Math.abs(a - index) - Math.abs(b - index) || b - a)
  return [...(next === null ? [] : [next]), ...others].slice(0, AHEAD_MAX)
}

/**
 * Where the user lands once a removed exercise is out of the list: the index
 * of `landingId`, or null while there is nothing to land (no removal, or it
 * doesn't show in the list yet).
 */
export function landingIndex(
  exercises: SessionExerciseDetail[],
  landingId: number | null,
  removedId: number | null
): number | null {
  if (landingId === null) return null
  if (removedId !== null && exercises.some((ex) => ex.session_exercise.id === removedId)) return null
  const index = exercises.findIndex((ex) => ex.session_exercise.id === landingId)
  return index === -1 ? null : index
}

/**
 * How far the page has to be scrolled for `block` to stand clear of what
 * covers its bottom edge, or null when it already does. Never so far that the
 * top of the block would leave the screen.
 */
export function scrollToShow({
  block,
  scrolled,
  height,
  covered,
  air,
}: {
  block: { top: number; bottom: number }
  /** How far it is scrolled now. */
  scrolled: number
  /** Height of the whole page, also while the keyboard makes it shorter: it closes when a set is logged. */
  height: number
  covered: number
  /** Kept free above and below the block. */
  air: number
}): number | null {
  const wanted = Math.min(block.bottom + air - (height - covered), block.top - air)
  return wanted > scrolled + 1 ? wanted : null
}
