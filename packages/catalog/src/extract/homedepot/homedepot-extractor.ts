import { parseMoney } from "../../money/parse-money.ts";
import { findFirst, type PageNode } from "../../page/page-node.ts";
import type { Money } from "../../product-snapshot.ts";
import type { SupportedSite } from "../../sites/shopping-sites.ts";
import {
  createLayeredExtractor,
  jsonLdSource,
  metaSource,
  namedSource,
  type LayeredSource,
} from "../shared/layered-reader.ts";
import type { SiteExtractor } from "../site-extractor.ts";
import { parseHomeDepotProductUrl } from "./homedepot-url.ts";

// Home Depot's main price block splits the price across spans: "$", "129", "00".
const PRICE_BLOCK = ".price-format__main-price";
const SYMBOL = /^\D+$/;
const WHOLE = /^\d[\d,]*$/;
const CENTS = /^\d{2}$/;
const HAS_DECIMALS = /\d[.,]\d{2}(?!\d)/;

/**
 * The price in Home Depot's price block, for pages whose JSON-LD omits it. A block split into symbol,
 * dollars and cents is joined with the decimal point the page draws; a block that is not split is read
 * only when its text has the decimals, so "$12900" is never read as 12,900.
 *
 * @example homeDepotPriceSource("USD")(page, ref) // { price: { amount: 129, currency: "USD" } }
 */
export function homeDepotPriceSource(currency: string): LayeredSource {
  return namedSource("homedepot-price", (page) => {
    const block = findFirst(page, PRICE_BLOCK);
    const price = block === null ? undefined : blockPrice(block, currency);
    return price === undefined ? null : { price };
  });
}

function blockPrice(block: PageNode, currency: string): Money | undefined {
  const parts = block
    .findAll("span")
    .map((span) => span.text())
    .filter((text) => text !== "");
  const [symbol = "", whole = "", cents = ""] = parts;
  if (parts.length === 3 && SYMBOL.test(symbol) && WHOLE.test(whole) && CENTS.test(cents)) {
    return parseMoney(`${symbol}${whole}.${cents}`, currency) ?? undefined;
  }
  const text = block.text();
  return HAS_DECIMALS.test(text) ? (parseMoney(text, currency) ?? undefined) : undefined;
}

/**
 * Home Depot product pages (beta: no captured page yet): JSON-LD, then the price block, then Open Graph.
 *
 * @example createHomeDepotExtractor(shoppingSite("homedepot.com")).productIdFromUrl("https://www.homedepot.com/p/x/312345678") // "312345678"
 */
export function createHomeDepotExtractor(site: SupportedSite): SiteExtractor {
  return createLayeredExtractor(site, {
    parseProductUrl: parseHomeDepotProductUrl,
    sources: [jsonLdSource, homeDepotPriceSource(site.currency), metaSource],
  });
}
