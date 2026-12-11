import type { ShoppingSite } from "../../sites/shopping-site.ts";
import type { ProductUrlRef } from "../shared/json-ld-extractor.ts";
import { parseProductPath } from "../shared/product-path.ts";

// Product pages: /p/<slug>/<UPC>; the UPC is all digits.
const PRODUCT_PATH = /^\/p\/[^/]+\/(?<id>\d+)\/?$/;

/**
 * Recognises a Dollar General product-page URL; null for anything else. The id is the product's UPC.
 *
 * @example parseDollarGeneralProductUrl("https://www.dollargeneral.com/p/clorox-bleach/044600322607", dollarGeneral)
 * // { productId: "044600322607", canonicalUrl: "https://www.dollargeneral.com/p/clorox-bleach/044600322607" }
 */
export function parseDollarGeneralProductUrl(pageUrl: string, site: ShoppingSite): ProductUrlRef | null {
  return parseProductPath(pageUrl, site, PRODUCT_PATH);
}
