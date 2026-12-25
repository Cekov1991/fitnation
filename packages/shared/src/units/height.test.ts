import { describe, expect, it } from 'vitest';
import { BOUNDS, MAX_INCHES, defaultUnitSystem, formatHeight, joinFeet, splitFeet } from '../units';

describe('an imperial height in feet and inches', () => {
  it('splits whole inches the way people say them', () => {
    expect(splitFeet(69)).toEqual({ feet: 5, inches: 9 });
    expect(splitFeet(72)).toEqual({ feet: 6, inches: 0 });
    expect(splitFeet(59)).toEqual({ feet: 4, inches: 11 });
  });

  it('puts back exactly what it split, over the whole range the form accepts', () => {
    const { min, max } = BOUNDS.height.imperial;
    for (let height = min; height <= max; height++) {
      const { feet, inches } = splitFeet(height);
      expect(inches).toBeLessThanOrEqual(MAX_INCHES);
      expect(joinFeet(feet, inches)).toBe(height);
    }
  });

  it('never reads a height as twelve inches', () => {
    // The API rounds to whole inches; a stray decimal must not become 5'12".
    expect(splitFeet(71.8)).toEqual({ feet: 6, inches: 0 });
  });

  it('reads a height in its own unit', () => {
    expect(formatHeight(69, 'imperial')).toBe(`5'9"`);
    expect(formatHeight(175, 'metric')).toBe('175 cm');
    expect(formatHeight(175, null)).toBe('175 cm');
  });
});

describe('defaultUnitSystem', () => {
  it.each(['America/New_York', 'America/Chicago', 'America/Phoenix', 'Pacific/Honolulu', 'America/Indiana/Knox', 'America/Kentucky/Louisville', 'US/Eastern'])(
    'opens in pounds and feet in %s',
    zone => {
      expect(defaultUnitSystem(zone)).toBe('imperial');
    },
  );

  it.each(['Europe/Skopje', 'Europe/London', 'America/Toronto', 'America/Mexico_City', 'America/Argentina/Buenos_Aires', 'Australia/Sydney', 'UTC'])(
    'opens in kilos and centimetres in %s',
    zone => {
      expect(defaultUnitSystem(zone)).toBe('metric');
    },
  );

  it('opens in kilos and centimetres when the phone does not say where it is', () => {
    expect(defaultUnitSystem(null)).toBe('metric');
    expect(defaultUnitSystem(undefined)).toBe('metric');
    expect(defaultUnitSystem('')).toBe('metric');
  });
});
