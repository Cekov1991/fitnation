import { useEffect, useState } from "react";

import { currentVisit, visitLinks } from "@/lib/store-links";

const PLAIN = visitLinks({ search: "", userAgent: "", maxTouchPoints: 0 });

/**
 * The store links for this visit. The page is built once for everybody, so it
 * starts with the plain links. In the browser they get the name in the address
 * (`?from=`), and `own` becomes the store of the phone in hand.
 */
export function useStoreLinks() {
  const [links, setLinks] = useState(PLAIN);
  useEffect(() => setLinks(visitLinks(currentVisit())), []);
  return links;
}
