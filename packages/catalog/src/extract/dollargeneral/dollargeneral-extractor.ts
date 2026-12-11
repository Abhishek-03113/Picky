import { parseMoney } from "../../money/parse-money.ts";
import { findFirst } from "../../page/page-node.ts";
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
import { parseDollarGeneralProductUrl } from "./dollargeneral-url.ts";

// `<span class="product-price">$6.50<small class="product__price-reg">reg $9.00</small></span>`
const PRICE = ".product-price";
const REGULAR_PRICE = ".product__price-reg";
const REG_WORD = /\breg\b/i;
const GTIN_DIGITS = /^\d{8,14}$/;

/**
 * Dollar General's JSON-LD without its `sku`, an internal number; the URL's id (a UPC) is the product id
 * and, when it has 8 to 14 digits, the barcode.
 *
 * @example dollarGeneralJsonLdSource(page, { productId: "013100301632", canonicalUrl }) // { title: "…", gtin: "013100301632", … }
 */
export const dollarGeneralJsonLdSource = namedSource("json-ld", (page, ref) => {
  const fields = jsonLdSource(page, ref);
  const urlBarcode = GTIN_DIGITS.test(ref.productId) ? ref.productId : undefined;
  return { ...fields, sku: undefined, gtin: fields?.gtin ?? urlBarcode };
});

/**
 * The shown price and the "reg" price inside it. The price is the block's text outside the "reg" note.
 *
 * @example dollarGeneralPriceSource("USD")(page, ref) // { price: { amount: 6.5, currency: "USD" }, listPrice: { amount: 9, currency: "USD" } }
 */
export function dollarGeneralPriceSource(currency: string): LayeredSource {
  return namedSource("dollargeneral-price", (page) => {
    const block = findFirst(page, PRICE);
    if (block === null) return null;
    const regularText = findFirst(block, REGULAR_PRICE)?.text() ?? "";
    const price = parseMoney(block.text().replace(regularText, ""), currency) ?? undefined;
    const regular = regularText === "" ? null : parseMoney(regularText.replace(REG_WORD, ""), currency);
    return { price, listPrice: regular !== null && isAbove(regular, price) ? regular : undefined };
  });
}

function isAbove(listPrice: Money, price: Money | undefined): boolean {
  return price === undefined || listPrice.amount > price.amount;
}

/**
 * Dollar General product pages (beta: no captured page yet): JSON-LD, then the shown price, then Open Graph.
 *
 * @example createDollarGeneralExtractor(shoppingSite("dollargeneral.com")).productIdFromUrl("https://www.dollargeneral.com/p/x/044600322607") // "044600322607"
 */
export function createDollarGeneralExtractor(site: SupportedSite): SiteExtractor {
  return createLayeredExtractor(site, {
    parseProductUrl: parseDollarGeneralProductUrl,
    sources: [dollarGeneralJsonLdSource, dollarGeneralPriceSource(site.currency), metaSource],
  });
}
