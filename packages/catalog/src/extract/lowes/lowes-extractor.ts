import type { SupportedSite } from "../../sites/shopping-sites.ts";
import { createLayeredExtractor, jsonLdSource, metaSource } from "../shared/layered-reader.ts";
import type { SiteExtractor } from "../site-extractor.ts";
import { parseLowesProductUrl } from "./lowes-url.ts";

/**
 * Lowe's product pages (beta: no captured page yet): JSON-LD, then Open Graph. Lowe's price depends on the
 * shopper's chosen store, which the JSON-LD on the page reflects.
 *
 * @example createLowesExtractor(shoppingSite("lowes.com")).productIdFromUrl("https://www.lowes.com/pd/x/5013491") // "5013491"
 */
export function createLowesExtractor(site: SupportedSite): SiteExtractor {
  return createLayeredExtractor(site, {
    parseProductUrl: parseLowesProductUrl,
    sources: [jsonLdSource, metaSource],
  });
}
