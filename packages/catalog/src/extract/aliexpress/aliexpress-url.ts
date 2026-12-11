import type { ShoppingSite } from "../../sites/shopping-site.ts";
import type { ProductUrlRef } from "../shared/json-ld-extractor.ts";
import { parseProductPath } from "../shared/product-path.ts";

// Product pages: /item/<item id>.html; the item id is all digits.
const PRODUCT_PATH = /^\/item\/(?<id>\d+)\.html$/;

/**
 * Recognises an AliExpress product-page URL; null for anything else. The canonical URL drops the long
 * tracking query AliExpress adds to every link.
 *
 * @example parseAliExpressProductUrl("https://www.aliexpress.com/item/1005006123456789.html?spm=a2g0o", aliexpress)
 * // { productId: "1005006123456789", canonicalUrl: "https://www.aliexpress.com/item/1005006123456789.html" }
 */
export function parseAliExpressProductUrl(pageUrl: string, site: ShoppingSite): ProductUrlRef | null {
  return parseProductPath(pageUrl, site, PRODUCT_PATH);
}
