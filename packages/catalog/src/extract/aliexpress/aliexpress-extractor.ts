import type { SupportedSite } from "../../sites/shopping-sites.ts";
import { createLayeredExtractor, jsonLdSource, metaSource } from "../shared/layered-reader.ts";
import { shownPriceSource } from "../shared/shown-price-source.ts";
import type { SiteExtractor } from "../site-extractor.ts";
import { parseAliExpressProductUrl } from "./aliexpress-url.ts";

// AliExpress shows prices in the visitor's currency, so a shown price counts only when it says which one.
const VISITOR_CURRENCY = undefined;

/**
 * AliExpress product pages (beta: no captured page yet): JSON-LD, then the shown price, then Open Graph.
 * The currency always comes from the page (the offer's priceCurrency, the meta currency tag, or the
 * symbol or code next to the shown price), never from the registry.
 *
 * @example createAliExpressExtractor(shoppingSite("aliexpress.com")).productIdFromUrl("https://www.aliexpress.com/item/1005006123456789.html") // "1005006123456789"
 */
export function createAliExpressExtractor(site: SupportedSite): SiteExtractor {
  return createLayeredExtractor(site, {
    parseProductUrl: parseAliExpressProductUrl,
    sources: [
      jsonLdSource,
      shownPriceSource("aliexpress-price", ['[class*="price-default--current"]'], VISITOR_CURRENCY),
      metaSource,
    ],
  });
}
