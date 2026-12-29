/**
 * Which way every item of a `SoftList` goes when the list changes, kept apart
 * from the drawing so it can be tested.
 *
 * An item is known by its `place` ("set-2"), and by the `face` it shows there
 * ("waiting", then "open", then "done"). The place stays, the face turns.
 */
export interface Spot {
  place: string
  face: string
}

export type Move =
  /** It was here already, or the list is new: nothing to see. */
  | 'still'
  /** Not here before: it unfolds and the rest makes room. */
  | 'unfold'
  /** Another face at the same place: the old one fades over it while the height changes. */
  | 'turn'
  /** It stood one place higher and comes down to this one. */
  | 'step'

/**
 * How each item gets from the list as it was to the list as it is.
 *
 * `stepping` is the face that travels: when a set is logged, the open card
 * moves down to the next place and uncovers the finished row it leaves
 * behind, so that one has nothing to do. Only downwards and only by one:
 * anything else turns where it stands.
 */
export function movesOf(before: readonly Spot[], after: readonly Spot[], stepping?: string): Move[] {
  const was = new Map(before.map((spot) => [spot.place, spot.face]))
  const stepsTo = after.findIndex(
    (spot, i) =>
      i > 0 &&
      spot.face === stepping &&
      was.has(spot.place) &&
      was.get(spot.place) !== stepping &&
      after[i - 1].face !== stepping &&
      was.get(after[i - 1].place) === stepping
  )
  return after.map((spot, i) => {
    if (stepsTo !== -1 && i === stepsTo) return 'step'
    if (stepsTo !== -1 && i === stepsTo - 1) return 'still'
    if (!was.has(spot.place)) return 'unfold'
    return was.get(spot.place) === spot.face ? 'still' : 'turn'
  })
}

/** An item that is no longer in the list, and what it stood under while it folds away. */
export type Leaving<T extends Spot> = T & { under: string | null }

/** The items `after` no longer has, each with the place it stood under. */
export function leavingOf<T extends Spot>(before: readonly T[], after: readonly Spot[]): Leaving<T>[] {
  const stays = new Set(after.map((spot) => spot.place))
  return before.flatMap((spot, i) =>
    stays.has(spot.place) ? [] : [{ ...spot, under: before[i - 1]?.place ?? null }]
  )
}

/** The list to draw: every item, and the ones on their way out where they stood. */
export function withLeaving<T extends Spot>(items: readonly T[], leaving: readonly Leaving<T>[]): T[] {
  const all: T[] = [...items]
  for (const spot of leaving) {
    const above = all.findIndex((other) => other.place === spot.under)
    all.splice(above + 1, 0, spot)
  }
  return all
}

export interface Rest {
  top: number
  bottom: number
}

/**
 * Where every item will come to rest, from the heights they have measured.
 * Null until the last one has: half an answer would point to the wrong place.
 */
export function restsOf(items: readonly Spot[], heightOf: (spot: Spot) => number | undefined): Record<string, Rest> | null {
  const rests: Record<string, Rest> = {}
  let top = 0
  for (const spot of items) {
    const height = heightOf(spot)
    if (height === undefined) return null
    rests[spot.place] = { top, bottom: top + height }
    top += height
  }
  return rests
}
