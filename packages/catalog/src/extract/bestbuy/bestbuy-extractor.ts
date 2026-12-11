import { parseMoney } from "../../money/parse-money.ts";
import { firstText, type PageNode } from "../../page/page-node.ts";
import type { Money } from "../../product-snapshot.ts";
import type { SupportedSite } from "../../sites/shopping-sites.ts";
import { storeRegionMessage } from "../../sites/site-copy.ts";
import {
  createLayeredExtractor,
  jsonLdSource,
  metaSource,
  namedSource,
  type LayeredSource,
} from "../shared/layered-reader.ts";
import type { SiteExtractor } from "../site-extractor.ts";
import { extractBestBuySpecGroups } from "./bestbuy-specs.ts";
import { parseBestBuyProductUrl } from "./bestbuy-url.ts";

// The price block's own spans: the div's text repeats the price, and a monthly-payment span sits beside it.
const PRICE_SELECTORS = [
  'div[data-testid="price-block-customer-price"] > span:not([data-testid="price-block-suggested-monthly-payment-price"])',
] as const;
const LIST_PRICE_SELECTORS = [
  'div[data-testid="price-block-regular-price"] [data-testid="price-block-regular-price-message-text"] span',
] as const;

/**
 * The price and was price shown in Best Buy's price block, for pages whose JSON-LD omits them; `currency`
 * is used for a bare amount.
 *
 * @example bestBuyPriceSource("USD")(page, ref) // { price: { amount: 529, currency: "USD" }, listPrice: { amount: 599.99, currency: "USD" } }
 */
export function bestBuyPriceSource(currency: string): LayeredSource {
  return namedSource("bestbuy-price", (page) => ({
    price: shownPrice(page, PRICE_SELECTORS, currency),
    listPrice: shownPrice(page, LIST_PRICE_SELECTORS, currency),
  }));
}

function shownPrice(page: PageNode, selectors: readonly string[], currency: string): Money | undefined {
  const text = firstText(page, selectors);
  return (text === null ? null : parseMoney(text, currency)) ?? undefined;
}

// The product name block, the only place a discontinued item's page names it (no JSON-LD, h1 or og:title).
const NAME_BLOCK = "div.font-500.text-5.leading-5.text-default";
// Refurbished product pages style their "About refurbished" box the same way as the name.
const NOT_A_NAME = /^about refurbished$/i;
const COUNTRY_PICKER_TITLE = /select your country/i;

/**
 * The product name as the page renders it, last: a discontinued item's page states it nowhere else.
 *
 * @example bestBuyNameSource(page, ref) // { title: "Sony 55\" Class BRAVIA 7 4K TV" }
 */
export const bestBuyNameSource: LayeredSource = namedSource("bestbuy-name", (page) => ({
  title: page
    .findAll(NAME_BLOCK)
    .map((block) => block.text())
    .find((text) => text !== "" && !NOT_A_NAME.test(text)),
}));

/**
 * Best Buy product pages.
 *
 * @example createBestBuyExtractor(shoppingSite("bestbuy.com")).extract(parseHtmlPage(html), url, new Date())
 */
export function createBestBuyExtractor(site: SupportedSite): SiteExtractor {
  return createLayeredExtractor(site, {
    parseProductUrl: parseBestBuyProductUrl,
    sources: [jsonLdSource, bestBuyPriceSource(site.currency), metaSource, bestBuyNameSource],
    readSpecGroups: extractBestBuySpecGroups,
    // Visitors outside the US get a country picker instead of the product.
    noProductMessage: (page) =>
      COUNTRY_PICKER_TITLE.test(firstText(page, ["title"]) ?? "")
        ? storeRegionMessage(site.label, "US", "United States")
        : null,
  });
}
