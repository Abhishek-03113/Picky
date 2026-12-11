import type { ShoppingSite } from "../../sites/shopping-site.ts";
import type { ProductUrlRef } from "../shared/json-ld-extractor.ts";
import { parseProductPath } from "../shared/product-path.ts";

// Product pages: /p/<slug>/<item id> or /p/<item id>; the item id is all digits.
const PRODUCT_PATH = /^\/p\/(?:[^/]+\/)?(?<id>\d+)\/?$/;

/**
 * Recognises a Home Depot product-page URL; null for anything else.
 *
 * @example parseHomeDepotProductUrl("https://www.homedepot.com/p/Drill-Kit/312345678?MERCH=x", homeDepot)
 * // { productId: "312345678", canonicalUrl: "https://www.homedepot.com/p/Drill-Kit/312345678" }
 */
export function parseHomeDepotProductUrl(pageUrl: string, site: ShoppingSite): ProductUrlRef | null {
  return parseProductPath(pageUrl, site, PRODUCT_PATH);
}
