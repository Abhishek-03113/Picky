import type { ShoppingSite } from "../../sites/shopping-site.ts";
import type { ProductUrlRef } from "../shared/json-ld-extractor.ts";
import { parseProductPath } from "../shared/product-path.ts";

// Product pages: /pd/<slug>/<item id>; the item id is all digits.
const PRODUCT_PATH = /^\/pd\/[^/]+\/(?<id>\d+)\/?$/;

/**
 * Recognises a Lowe's product-page URL; null for anything else.
 *
 * @example parseLowesProductUrl("https://www.lowes.com/pd/Drill-Kit/5013491?idProductFound=true", lowes)
 * // { productId: "5013491", canonicalUrl: "https://www.lowes.com/pd/Drill-Kit/5013491" }
 */
export function parseLowesProductUrl(pageUrl: string, site: ShoppingSite): ProductUrlRef | null {
  return parseProductPath(pageUrl, site, PRODUCT_PATH);
}
