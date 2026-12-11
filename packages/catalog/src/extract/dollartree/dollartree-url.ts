import type { ShoppingSite } from "../../sites/shopping-site.ts";
import type { ProductUrlRef } from "../shared/json-ld-extractor.ts";
import { parseProductPath } from "../shared/product-path.ts";

// Product pages: /<slug>/<product id>; the product id is all digits, which keeps category pages out.
const PRODUCT_PATH = /^\/[^/]+\/(?<id>\d+)\/?$/;

/**
 * Recognises a Dollar Tree product-page URL; null for anything else.
 *
 * @example parseDollarTreeProductUrl("https://www.dollartree.com/clear-plastic-cups-16-oz/123456", dollarTree)
 * // { productId: "123456", canonicalUrl: "https://www.dollartree.com/clear-plastic-cups-16-oz/123456" }
 */
export function parseDollarTreeProductUrl(pageUrl: string, site: ShoppingSite): ProductUrlRef | null {
  return parseProductPath(pageUrl, site, PRODUCT_PATH);
}
