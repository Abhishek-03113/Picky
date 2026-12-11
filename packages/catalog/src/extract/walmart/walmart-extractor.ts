import type { SupportedSite } from "../../sites/shopping-sites.ts";
import { createLayeredExtractor, jsonLdSource, metaSource, type LayeredSiteRules } from "../shared/layered-reader.ts";
import type { SiteExtractor } from "../site-extractor.ts";
import { readWalmartHighlights, readWalmartSpecGroups, walmartNextDataSource } from "./walmart-next-data.ts";
import { parseWalmartProductUrl } from "./walmart-url.ts";

/**
 * Walmart's reading rules: its `__NEXT_DATA__` page state first (the whole image gallery, the was price,
 * specs and short-description bullets; used only when it is for the item in the URL), then JSON-LD (which
 * lists one image), then meta tags.
 *
 * @example walmartRules(shoppingSite("walmart.com")).sources.length // 3
 */
export function walmartRules(site: SupportedSite): LayeredSiteRules {
  return {
    parseProductUrl: parseWalmartProductUrl,
    sources: [walmartNextDataSource(site.currency), jsonLdSource, metaSource],
    readSpecGroups: readWalmartSpecGroups,
    readHighlights: readWalmartHighlights,
  };
}

/**
 * Walmart product pages (beta: no captured fixture yet).
 *
 * @example createWalmartExtractor(shoppingSite("walmart.com")).productIdFromUrl("https://www.walmart.com/ip/x/123") // "123"
 */
export function createWalmartExtractor(site: SupportedSite): SiteExtractor {
  return createLayeredExtractor(site, walmartRules(site));
}
