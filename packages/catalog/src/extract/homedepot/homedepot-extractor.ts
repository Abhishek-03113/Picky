import type { PageNode } from "../../page/page-node.ts";
import type { Money } from "../../product-snapshot.ts";
import type { SupportedSite } from "../../sites/shopping-sites.ts";
import { isStrikethroughPrice, parseJsonLdNodes, readJsonLdProduct } from "../shared/json-ld-product.ts";
import { jsonAt, jsonList, jsonNumber, jsonText } from "../shared/json-path.ts";
import {
  createLayeredExtractor,
  jsonLdSource,
  metaSource,
  namedSource,
  type LayeredSource,
} from "../shared/layered-reader.ts";
import type { SiteExtractor } from "../site-extractor.ts";
import { homeDepotItemState } from "./homedepot-state.ts";
import { parseHomeDepotProductUrl } from "./homedepot-url.ts";

/**
 * Home Depot's JSON-LD, with the struck-through price as the list price. Its `sku` is a store SKU, not the
 * item number in the URL (and in `productID`), so it is left out and the URL's item id is the product id.
 *
 * @example homeDepotJsonLdSource(page, ref) // { title: "Milwaukee M18 …", price: { amount: 99, currency: "USD" }, listPrice: { amount: 199, currency: "USD" } }
 */
export const homeDepotJsonLdSource = namedSource("json-ld", (page, ref) => {
  const fields = jsonLdSource(page, ref);
  if (fields === null) return null;
  const listPrice = strikethroughPrice(page);
  return {
    ...fields,
    sku: undefined,
    listPrice: listPrice !== undefined && isAbove(listPrice, fields.price) ? listPrice : undefined,
  };
});

/**
 * List price and availability from Home Depot's Apollo state, for what the JSON-LD leaves out.
 *
 * @example homeDepotStateSource(site.currency)(page, ref) // { listPrice: { amount: 199, currency: "USD" }, availability: "In stock" }
 */
export function homeDepotStateSource(currency: string): LayeredSource {
  return namedSource("homedepot-apollo-state", (page, ref) => {
    const state = homeDepotItemState(page, ref.productId, readJsonLdProduct(page)?.price?.currency ?? currency);
    return state === undefined ? null : { listPrice: state.listPrice, availability: state.availability };
  });
}

// The offer's priceSpecification whose priceType is https://schema.org/StrikethroughPrice.
function strikethroughPrice(page: PageNode): Money | undefined {
  const specification = page
    .findAll('script[type="application/ld+json"]')
    .flatMap((script) => parseJsonLdNodes(script.text()))
    .flatMap((node) => oneOrMany(jsonAt(node, ["offers"])))
    .flatMap((offer) => oneOrMany(jsonAt(offer, ["priceSpecification"])))
    .find((candidate) => isStrikethroughPrice(jsonText(jsonAt(candidate, ["priceType"]))));
  const amount = jsonNumber(jsonAt(specification, ["price"]));
  const currency = jsonText(jsonAt(specification, ["priceCurrency"]));
  return amount === undefined || currency === undefined ? undefined : { amount, currency };
}

function oneOrMany(value: unknown): readonly unknown[] {
  return value === undefined ? [] : Array.isArray(value) ? jsonList(value) : [value];
}

function isAbove(listPrice: Money, price: Money | undefined): boolean {
  return price === undefined || (listPrice.currency === price.currency && listPrice.amount > price.amount);
}

/**
 * Home Depot product pages (beta: no captured page yet): JSON-LD, then the Apollo page state for list price
 * and availability, then Open Graph. The product id is the URL's item number.
 *
 * @example createHomeDepotExtractor(shoppingSite("homedepot.com")).productIdFromUrl("https://www.homedepot.com/p/x/312345678") // "312345678"
 */
export function createHomeDepotExtractor(site: SupportedSite): SiteExtractor {
  return createLayeredExtractor(site, {
    parseProductUrl: parseHomeDepotProductUrl,
    sources: [homeDepotJsonLdSource, homeDepotStateSource(site.currency), metaSource],
  });
}
