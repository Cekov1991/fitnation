import { describe, expect, it } from "vitest";

import {
  APP_STORE_PROVIDER_TOKEN,
  APP_STORE_URL,
  PLAY_STORE_URL,
  linkName,
  storeLinks,
  visitLinks,
} from "./store-links";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15";
const INSTAGRAM_ON_IPHONE = `${IPHONE} (KHTML, like Gecko) Mobile/22B83 Instagram 361.0`;
const PIXEL = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

describe("linkName", () => {
  it.each([
    ["?from=tiktok-reel-4", "tiktok-reel-4"],
    ["?from=TikTok%20Reel%204", "tiktok-reel-4"],
    ["?from=ig_story&fbclid=xyz", "ig-story"],
    ["?utm_source=x&from=instagram", "instagram"],
    ["?from=-youtube-", "youtube"],
    ["?from=facebook-the-stuck-regular-video-2", "facebook-the-stuck-regular-vid"],
    ["?from=facebook-a-name-of-thirty-one-c", "facebook-a-name-of-thirty-one"],
    ['?from="><script>', "script"],
  ])("%s is %s", (search, expected) => {
    expect(linkName(search)).toBe(expected);
  });

  it.each(["", "?", "?from=", "?from=%20", "?from=!!!", "?fbclid=xyz"])("%s has none", (search) => {
    expect(linkName(search)).toBeNull();
  });
});

describe("storeLinks", () => {
  it("leaves both store pages as they are without a name", () => {
    expect(storeLinks(null, "123456")).toEqual({
      appStore: APP_STORE_URL,
      googlePlay: PLAY_STORE_URL,
    });
  });

  // The format of Google's own link builder (googleanalytics/ga-dev-tools).
  it("gives Google Play the source and the name", () => {
    expect(storeLinks("tiktok-reel-4").googlePlay).toBe(
      "https://play.google.com/store/apps/details?id=com.fitnation.app&referrer=utm_source%3Dtiktok%26utm_campaign%3Dtiktok-reel-4",
    );
  });

  it("gives Apple the name together with our number, which it only counts as a pair", () => {
    expect(storeLinks("tiktok-reel-4", "123456").appStore).toBe(
      `${APP_STORE_URL}?pt=123456&ct=tiktok-reel-4&mt=8`,
    );
    expect(storeLinks("tiktok-reel-4", "").appStore).toBe(APP_STORE_URL);
  });

  it("has a number that Apple could have given us, or none yet", () => {
    expect(APP_STORE_PROVIDER_TOKEN).toMatch(/^\d*$/);
  });
});

describe("visitLinks", () => {
  const open = (userAgent: string, maxTouchPoints: number) =>
    visitLinks({ search: "?from=instagram", userAgent, maxTouchPoints });

  it.each([
    ["an iPhone", IPHONE, 5],
    ["Instagram's own browser on an iPhone", INSTAGRAM_ON_IPHONE, 5],
    ["an iPad that calls itself a Mac", MAC, 5],
  ])("sends %s to the App Store", (_what, userAgent, touch) => {
    const links = open(userAgent, touch);
    expect(links.own).toBe(links.appStore);
  });

  it("sends an Android phone to Google Play, with the name", () => {
    const links = open(PIXEL, 5);
    expect(links.own).toBe(links.googlePlay);
    expect(links.own).toContain("utm_campaign%3Dinstagram");
  });

  it.each([
    ["a Mac", MAC, 0],
    ["a Windows computer with a touch screen", WINDOWS, 10],
  ])("leaves %s to pick", (_what, userAgent, touch) => {
    expect(open(userAgent, touch).own).toBeNull();
  });
});
