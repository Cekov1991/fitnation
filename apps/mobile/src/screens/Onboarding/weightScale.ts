import { BOUNDS } from '@fit-nation/shared'
import type { UnitSystem } from '@fit-nation/shared'

/** Units between two numbers on the ruler; the scale starts and ends on one. */
export const SCALE_BLOCK = 10

/** Where the ruler opens for someone who has not said yet. */
const OPENS_AT_METRIC = 75

/** The ruler's ends: the first and last round number the profile accepts. */
export function weightScale(unit: UnitSystem): { min: number; max: number } {
  const { min, max } = BOUNDS.weight[unit]
  return { min: Math.ceil(min / SCALE_BLOCK) * SCALE_BLOCK, max: Math.floor(max / SCALE_BLOCK) * SCALE_BLOCK }
}

export function clampWeight(weight: number, unit: UnitSystem): number {
  const { min, max } = weightScale(unit)
  return Math.min(max, Math.max(min, Math.round(weight)))
}

/**
 * The number at the same spot of the other unit's range, so the ruler does not
 * jump to someone else's weight when the unit is switched. It is a place to
 * start from, read and confirmed by the person: what is sent is the number on
 * the screen with its unit, and the server converts (ADR 0001).
 */
export function sameSpot(weight: number, from: UnitSystem, to: UnitSystem): number {
  const a = BOUNDS.weight[from]
  const b = BOUNDS.weight[to]
  return clampWeight(b.min + ((weight - a.min) / (a.max - a.min)) * (b.max - b.min), to)
}

export function openingWeight(unit: UnitSystem): number {
  return sameSpot(OPENS_AT_METRIC, 'metric', unit)
}
