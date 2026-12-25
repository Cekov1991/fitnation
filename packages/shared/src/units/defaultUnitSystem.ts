import type { UnitSystem } from '../types/api';
import { isUsTimeZone } from '../utils/usTimeZone';

/**
 * The Unit System to open the sign-up questions in, before anyone has chosen:
 * pounds and feet for a phone in the US, kilos and centimetres everywhere else
 * and wherever the time zone is unknown.
 */
export function defaultUnitSystem(timeZone: string | null | undefined): UnitSystem {
  return isUsTimeZone(timeZone) ? 'imperial' : 'metric';
}
