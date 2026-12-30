/**
 * Nutrition is Deficit, Fit Nation's nutrition tracker, opened inside the app
 * (app #113; the server's part is backend #160, Deficit's is deficit #75 and
 * #78). The decisions the Profile row and the Nutrition screen make, kept pure
 * so they're tested without a phone.
 */

/** What the screen shows whenever Nutrition can't open, whatever the reason. */
export const NUTRITION_UNAVAILABLE = "Nutrition isn't available right now."

/**
 * The Profile row shows only while the server says the member can open
 * Nutrition. A payload cached before the server sent the field reads as off
 * (ADR 0004).
 */
export function showsNutrition(user: { nutrition?: boolean } | null | undefined): boolean {
  return user?.nutrition === true
}

/**
 * Deficit's one-time link with the app's look added, so Deficit opens in its
 * dark look too: `…/fitnation/login?code=…&theme=dark`.
 */
export function nutritionLink(url: string): string {
  const hashAt = url.indexOf('#')
  const base = hashAt === -1 ? url : url.slice(0, hashAt)
  const hash = hashAt === -1 ? '' : url.slice(hashAt)
  const separator = base.includes('?') ? '&' : '?'
  return `${base}${separator}theme=dark${hash}`
}

/** `https://deficit.fitnation.mk` from any address on it; null for anything that isn't http(s). */
export function originOf(url: string): string | null {
  const match = /^(https?):\/\/([^/?#]+)/i.exec(url)
  return match ? `${match[1].toLowerCase()}://${match[2].toLowerCase()}` : null
}

/**
 * Whether an address opens inside Nutrition: Deficit's own pages, and the
 * blank and data pages a browser makes for itself. Any other site opens in
 * the phone's browser.
 */
export function staysInside(url: string, deficitOrigin: string): boolean {
  if (/^(?:about:blank|about:srcdoc|data:|blob:)/i.test(url)) return true
  return originOf(url) === deficitOrigin
}

/**
 * What Deficit tells the app:
 * - its login ran out (deficit #78): the app opens Nutrition again with a new link;
 * - its page is drawn, numbers and all, so the app's opening can fade away. `day`:
 *   it is the day page, not the questions a new member is asked first;
 * - someone tapped the X on its page.
 */
export type NutritionMessage = { type: 'login-expired' } | { type: 'drawn'; day: boolean } | { type: 'close' }

/** Deficit's message from `window.ReactNativeWebView.postMessage`, or null for anything else. */
export function parseNutritionMessage(data: string): NutritionMessage | null {
  try {
    const parsed: unknown = JSON.parse(data)
    if (typeof parsed !== 'object' || parsed === null) return null
    const { type, day } = parsed as { type?: unknown; day?: unknown }
    if (type === 'login-expired' || type === 'close') return { type }
    if (type === 'drawn') return { type, day: day === true }
  } catch {
    // Not one of Deficit's messages.
  }
  return null
}

/**
 * Deficit fills the whole screen, under the clock too, so its page has to know
 * how much to leave free (dp). Run before its own code: `window.fitNation`.
 */
export function roomScript(room: { top: number; bottom: number }): string {
  return `window.fitNation = ${JSON.stringify({ top: Math.round(room.top), bottom: Math.round(room.bottom) })}; true;`
}

/**
 * A page that has loaded and still hasn't said "drawn" after this long never
 * will (an older Deficit, or its code broke). It is shown as it is, under an X
 * of the app's own: an iPhone has no back button to get out with.
 */
export const SILENT_MS = 2500

/**
 * A login that runs out again this soon after a new link isn't an expiry:
 * something is wrong, so the screen shows the error instead of opening
 * Nutrition again and again.
 */
export const REOPEN_GUARD_MS = 60_000

/** Whether the app opens Nutrition again by itself when Deficit says the login ran out. */
export function reopensAfterExpiry(linkOpenedAt: number | null, now: number): boolean {
  return linkOpenedAt === null || now - linkOpenedAt >= REOPEN_GUARD_MS
}
