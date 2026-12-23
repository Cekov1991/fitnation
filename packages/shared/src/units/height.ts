import type { UnitSystem } from '../types/api';

/**
 * An imperial height, the way people say it. The API's unit is whole inches and
 * stays whole inches: these only split the number for two input boxes and put
 * it back together, so nothing here converts between Unit Systems (ADR-0001).
 */
const INCHES_PER_FOOT = 12;

/** The most the inches box can hold: twelve is the next foot. */
export const MAX_INCHES = INCHES_PER_FOOT - 1;

/** 69 → 5 ft 9 in. */
export function splitFeet(height: number): { feet: number; inches: number } {
  const whole = Math.round(height);
  return { feet: Math.floor(whole / INCHES_PER_FOOT), inches: whole % INCHES_PER_FOOT };
}

/** 5 ft 9 in → 69. */
export function joinFeet(feet: number, inches: number): number {
  return feet * INCHES_PER_FOOT + inches;
}

/** A height to read, in its own unit: `175 cm`, `5'9"`. */
export function formatHeight(height: number, unitSystem?: UnitSystem | null): string {
  if (unitSystem !== 'imperial') return `${height} cm`;
  const { feet, inches } = splitFeet(height);
  return `${feet}'${inches}"`;
}
