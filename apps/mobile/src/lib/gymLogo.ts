import type { UserPartner } from '@fit-nation/shared'

/**
 * A gym's own logo, or null where the app shows its own: for everyone who is
 * with Fit Nation itself. The file the server has for Fit Nation is the app's
 * icon, a white square, while the app has the globe with nothing behind it.
 *
 * Only `is_house === false` means a gym. The server leaves the flag out for
 * Fit Nation's own members, so waiting for `true` would never find them
 * (the same reading as `showsChangeGymLine`).
 */
export function gymLogo(partner: Pick<UserPartner, 'is_house' | 'visual_identity'> | null | undefined): string | null {
  return isGym(partner) ? partner?.visual_identity?.logo || null : null
}

export function isGym(partner: Pick<UserPartner, 'is_house'> | null | undefined): boolean {
  return partner?.is_house === false
}
