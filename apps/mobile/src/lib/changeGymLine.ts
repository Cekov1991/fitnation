/**
 * The support line (ticket #96, backend ADR 0006): joining a gym is one-way,
 * and the only in-app mention of the way out is a low-prominence settings line:
 * "to change gyms, contact support". It shows exactly to the customers it is
 * for: those the API explicitly marks as on a real Partner (`is_house ===
 * false`). A House customer has no gym to change, and a missing flag (no
 * partner, or a server that leaves it out) fails quiet: no line until the API
 * says `false` (app ADR 0004).
 */
export function showsChangeGymLine(userPartnerIsHouse: boolean | undefined): boolean {
  return userPartnerIsHouse === false
}
