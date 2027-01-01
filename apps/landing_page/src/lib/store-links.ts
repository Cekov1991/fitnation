/**
 * The app's two store pages. A link of ours can carry the name of the post or ad
 * it sits in (`joinfitnation.com/get?from=tiktok-reel-4`), and the stores then
 * show how many people installed the app from it:
 *
 * - Google Play: Play Console → Grow users → Store presence → Store listings,
 *   filtered by UTM source and campaign.
 * - App Store: App Store Connect → Analytics → Acquisition → Campaigns, from five
 *   new downloads on.
 *
 * They show how many, never who, and this site keeps nothing: no cookie, no
 * storage, no count of its own. The privacy policy (Ads & Measurement) says
 * exactly that, so change them together.
 */
export const APP_STORE_URL = "https://apps.apple.com/app/fit-nation-the-movement/id6766201705";
export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.fitnation.app";

/**
 * The `pt=` number of our developer account. Apple only counts a link that has it.
 * App Store Connect puts it in the first campaign link you make there (Analytics →
 * Acquisition → Campaigns → +) and it stays the same after that. It is no secret:
 * it ends up in the link. While it is empty, only Google Play counts.
 */
export const APP_STORE_PROVIDER_TOKEN = "";

/** Apple's limit for the name of a campaign. */
const MAX_NAME_LENGTH = 30;

/**
 * The name in `?from=`, as both stores accept it, or null. These links are typed
 * by hand into bios and captions, so "TikTok Reel 4" counts as tiktok-reel-4.
 */
export function linkName(search: string): string | null {
  const name = (new URLSearchParams(search).get("from") ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-/, "")
    .slice(0, MAX_NAME_LENGTH)
    .replace(/-$/, "");
  return name || null;
}

/** Both store pages, carrying the name. Its first word is where it came from: tiktok-reel-4 is tiktok. */
export function storeLinks(name: string | null, providerToken = APP_STORE_PROVIDER_TOKEN) {
  const appStore = new URL(APP_STORE_URL);
  const googlePlay = new URL(PLAY_STORE_URL);
  if (name) {
    const source = name.split("-")[0] ?? name;
    const referrer = new URLSearchParams({ utm_source: source, utm_campaign: name });
    googlePlay.searchParams.set("referrer", referrer.toString());
    if (providerToken) {
      appStore.searchParams.set("pt", providerToken);
      appStore.searchParams.set("ct", name);
      appStore.searchParams.set("mt", "8");
    }
  }
  return { appStore: appStore.href, googlePlay: googlePlay.href };
}

export interface Visit {
  /** The part of the address from the question mark on. */
  search: string;
  userAgent: string;
  maxTouchPoints: number;
}

/** The store pages for one visit. `own` is the one for the phone in hand, null on a computer. */
export function visitLinks({ search, userAgent, maxTouchPoints }: Visit) {
  const links = storeLinks(linkName(search));
  // An iPad asks for computer pages and calls itself a Mac, but a Mac has no touch screen.
  const isApple =
    /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1);
  const own = isApple ? links.appStore : /Android/.test(userAgent) ? links.googlePlay : null;
  return { ...links, own };
}

/** This visit. Only in the browser: the pages are built once for everybody. */
export const currentVisit = (): Visit => ({
  search: window.location.search,
  userAgent: navigator.userAgent,
  maxTouchPoints: navigator.maxTouchPoints ?? 0,
});
