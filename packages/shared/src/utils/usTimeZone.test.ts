import { describe, expect, it } from 'vitest';
import { isUsTimeZone } from './usTimeZone';

describe('isUsTimeZone', () => {
  it('knows every corner of the US, by new and old names', () => {
    for (const zone of ['America/New_York', 'America/Chicago', 'America/Phoenix', 'America/Los_Angeles', 'America/Anchorage', 'Pacific/Honolulu', 'America/Indiana/Knox', 'America/North_Dakota/Center', 'US/Eastern']) {
      expect(isUsTimeZone(zone)).toBe(true);
    }
  });

  it('is not fooled by the rest of the Americas', () => {
    for (const zone of ['America/Toronto', 'America/Mexico_City', 'America/Sao_Paulo', 'America/Puerto_Rico', 'Europe/Skopje', 'Europe/London', 'UTC']) {
      expect(isUsTimeZone(zone)).toBe(false);
    }
  });

  it('says no when the phone does not say', () => {
    for (const zone of [null, undefined, '']) expect(isUsTimeZone(zone)).toBe(false);
  });
});
