import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import { Glow } from "@/components/landing/glow";
import { StoreBadges } from "@/components/landing/store-badges";
import { SITE_URL, logoUrl } from "@/components/landing/data";
import { currentVisit, visitLinks } from "@/lib/store-links";

const title = "Get Fit Nation";
const description = "The gym workout planner and tracker, for iPhone and Android.";

/**
 * The link for a bio, a caption or a video: `/get?from=<where>-<which one>`, for
 * example `/get?from=tiktok-reel-4`. A phone goes straight to its store, with that
 * name (src/lib/store-links.ts); a computer goes to the home page. What is on this
 * page is for when a phone doesn't open the store by itself.
 */
export const Route = createFileRoute("/get")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: `${SITE_URL}/get` },
    ],
  }),
  component: GetPage,
});

function GetPage() {
  useEffect(() => {
    const visit = currentVisit();
    window.location.replace(visitLinks(visit).own ?? `/${visit.search}`);
  }, []);

  return (
    <main className="relative isolate flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-gradient-soft px-5 py-16 text-center font-sans">
      <Glow className="left-1/2 top-[-12rem] h-[34rem] w-[34rem] -translate-x-1/2" />
      <img src={logoUrl} alt="" width={64} height={64} className="size-16 rounded-full" />
      <h1 className="mt-7 font-display text-4xl font-bold leading-[1.02] tracking-display text-navy sm:text-6xl">
        Get Fit Nation
      </h1>
      <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">
        Opening your store. If nothing happens, tap it here.
      </p>
      <StoreBadges className="mt-9" />
    </main>
  );
}
