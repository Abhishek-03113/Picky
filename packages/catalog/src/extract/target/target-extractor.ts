import type { SupportedSite } from "../../sites/shopping-sites.ts";
import { createLayeredExtractor, jsonLdSource, metaSource, type LayeredSiteRules } from "../shared/layered-reader.ts";
import type { SiteExtractor } from "../site-extractor.ts";
import { readTargetHighlights, readTargetStateSpecGroups, targetStateSource } from "./target-next-data.ts";
import { readTargetSpecGroups, targetDomSource } from "./target-page.ts";
import { parseTargetProductUrl } from "./target-url.ts";

/**
 * Target's reading rules: JSON-LD when a page has it, then `__NEXT_DATA__` page state (brand, rating, the
 * image gallery), then the rendered title and prices, then meta tags. Specs and highlights also come from
 * page state: the specifications block starts collapsed and is not in the page until opened, so the
 * rendered block is only the fallback.
 *
 * @example targetRules(shoppingSite("target.com")).sources.length // 4
 */
export function targetRules(site: SupportedSite): LayeredSiteRules {
  return {
    parseProductUrl: parseTargetProductUrl,
    sources: [jsonLdSource, targetStateSource, targetDomSource(site.currency), metaSource],
    readSpecGroups: (page, ref) => {
      const fromState = readTargetStateSpecGroups(page, ref);
      return fromState.length > 0 ? fromState : readTargetSpecGroups(page);
    },
    readHighlights: readTargetHighlights,
  };
}

/**
 * Target product pages (beta: no captured fixture yet).
 *
 * @example createTargetExtractor(shoppingSite("target.com")).productIdFromUrl("https://www.target.com/p/-/A-54191097") // "54191097"
 */
export function createTargetExtractor(site: SupportedSite): SiteExtractor {
  return createLayeredExtractor(site, targetRules(site));
}
