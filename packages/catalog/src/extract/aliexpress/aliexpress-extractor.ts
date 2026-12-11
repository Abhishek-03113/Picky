import { parseMoney } from "../../money/parse-money.ts";
import { firstText, type PageNode } from "../../page/page-node.ts";
import type { SupportedSite } from "../../sites/shopping-sites.ts";
import { textOrNull } from "../../text/normalize-text.ts";
import { createLayeredExtractor, jsonLdSource, metaSource, namedSource } from "../shared/layered-reader.ts";
import { shownPriceSource } from "../shared/shown-price-source.ts";
import type { SiteExtractor } from "../site-extractor.ts";
import { parseAliExpressProductUrl } from "./aliexpress-url.ts";

// AliExpress shows prices in the visitor's currency, so a shown price counts only when it says which one.
const VISITOR_CURRENCY = undefined;
const TITLE = '[data-pl="product-title"]';
const ORIGINAL_PRICE = '[class*="price-default--original"]';
const CHOSEN_OPTION = '[class*="sku-item--title"]';

/**
 * The page's own title (the JSON-LD name is a shorter search title) and the struck-through original price,
 * kept only when it names its currency.
 *
 * @example aliExpressShownSource(page, ref) // { title: "USB C Cable 3A Fast Charging …", listPrice: { amount: 72.88, currency: "INR" } }
 */
export const aliExpressShownSource = namedSource("aliexpress-shown", (page) => {
  const original = firstText(page, [ORIGINAL_PRICE]);
  return {
    title: firstText(page, [TITLE]) ?? undefined,
    listPrice: (original === null ? null : parseMoney(original, VISITOR_CURRENCY)) ?? undefined,
  };
});

/**
 * The chosen options as the page lists them above each option row, joined.
 *
 * @example readAliExpressVariant(page) // "Color: Pink, Cable Length: 0.3m"
 */
export function readAliExpressVariant(page: PageNode): string | null {
  const options = page
    .findAll(CHOSEN_OPTION)
    .map((option) => textOrNull(option.text()))
    .filter((option) => option !== null);
  return options.length === 0 ? null : options.join(", ");
}

/**
 * AliExpress product pages (beta: no captured page yet): the page's title and original price, JSON-LD, the
 * shown price, then Open Graph. The currency always comes from the page (the offer's priceCurrency, the
 * meta currency tag, or the symbol or code next to the shown price), never from the registry.
 *
 * @example createAliExpressExtractor(shoppingSite("aliexpress.com")).productIdFromUrl("https://www.aliexpress.com/item/1005006123456789.html") // "1005006123456789"
 */
export function createAliExpressExtractor(site: SupportedSite): SiteExtractor {
  return createLayeredExtractor(site, {
    parseProductUrl: parseAliExpressProductUrl,
    sources: [
      aliExpressShownSource,
      jsonLdSource,
      shownPriceSource("aliexpress-price", ['[class*="price-default--current"]'], VISITOR_CURRENCY),
      metaSource,
    ],
    readVariant: readAliExpressVariant,
  });
}
