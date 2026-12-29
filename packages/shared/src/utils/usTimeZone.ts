/**
 * The time zones of the United States, from the tz database (zone.tab, "US")
 * with the old names some phones still report. The Indiana, Kentucky and North
 * Dakota families and the `US/…` aliases are matched by prefix.
 */
const US_TIME_ZONES: ReadonlySet<string> = new Set([
  'America/New_York',
  'America/Detroit',
  'America/Chicago',
  'America/Menominee',
  'America/Denver',
  'America/Boise',
  'America/Phoenix',
  'America/Los_Angeles',
  'America/Anchorage',
  'America/Juneau',
  'America/Sitka',
  'America/Metlakatla',
  'America/Yakutat',
  'America/Nome',
  'America/Adak',
  'Pacific/Honolulu',
  'America/Fort_Wayne',
  'America/Indianapolis',
  'America/Knox_IN',
  'America/Louisville',
  'America/Shiprock',
  'America/Atka',
]);
const US_FAMILIES = /^(?:US\/|America\/(?:Indiana|Kentucky|North_Dakota)\/)/;

/**
 * Whether a phone is in the United States, as far as it says so itself. False
 * wherever the time zone is unknown.
 *
 * The time zone and not the phone's language, on purpose: "English (United
 * States)" is what a great many phones outside the US are set to.
 */
export function isUsTimeZone(timeZone: string | null | undefined): boolean {
  if (!timeZone) return false;
  return US_TIME_ZONES.has(timeZone) || US_FAMILIES.test(timeZone);
}
