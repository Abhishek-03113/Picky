import type { SupportedSite } from "../../sites/shopping-sites.ts";
import { createLayeredExtractor, jsonLdSource, metaSource } from "../shared/layered-reader.ts";
import { shownPriceSource } from "../shared/shown-price-source.ts";
import type { SiteExtractor } from "../site-extractor.ts";
import { parseDollarGeneralProductUrl } from "./dollargeneral-url.ts";

/**
 * Dollar General product pages (beta: no captured page yet): JSON-LD, then the shown price, then Open Graph.
 *
 * @example createDollarGeneralExtractor(shoppingSite("dollargeneral.com")).productIdFromUrl("https://www.dollargeneral.com/p/x/044600322607") // "044600322607"
 */
export function createDollarGeneralExtractor(site: SupportedSite): SiteExtractor {
  return createLayeredExtractor(site, {
    parseProductUrl: parseDollarGeneralProductUrl,
    sources: [jsonLdSource, shownPriceSource("dollargeneral-price", [".product-price"], site.currency), metaSource],
  });
}
