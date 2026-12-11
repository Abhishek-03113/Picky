import type { ShoppingSite } from "./shopping-site.ts";
import { SHOPPING_SITES } from "./shopping-sites.ts";
import { shoppingStores, type ShoppingStore } from "./shopping-stores.ts";
import { siteDomain } from "./site-urls.ts";

// Indian English lists drop the Oxford comma: "Amazon, Croma and Flipkart".
const LIST_LOCALE = "en-IN";
// A store with more storefronts than this is named by its first ones and a count, so copy stays one line.
const MAX_NAMED_DOMAINS = 3;
const LEAD_DOMAINS = 2;

export type ListJoin = "and" | "or";

/**
 * Store names for UI copy, each store once however many storefronts it has, so every sentence that lists
 * the stores updates when one is added.
 *
 * @example supportedStoresText("or") // "Amazon or Flipkart"
 */
export function supportedStoresText(join: ListJoin = "and", sites: readonly ShoppingSite[] = SHOPPING_SITES): string {
  return formatList(
    shoppingStores(sites).map((store) => store.name),
    join,
  );
}

/**
 * Store names with their domains where a store has several, for copy that must say exactly where Picky
 * works (permissions, privacy).
 *
 * @example supportedDomainsText() // "Amazon (amazon.in and amazon.com) and Flipkart"
 */
export function supportedDomainsText(join: ListJoin = "and", sites: readonly ShoppingSite[] = SHOPPING_SITES): string {
  return formatList(storeNamesWithDomains(sites), join);
}

/**
 * Each store's name with its domains where it has several, as list items.
 *
 * @example storeNamesWithDomains() // ["Amazon (amazon.in and amazon.com)", "Flipkart"]
 */
export function storeNamesWithDomains(sites: readonly ShoppingSite[] = SHOPPING_SITES): string[] {
  return shoppingStores(sites).map(storeNameWithDomains);
}

/**
 * The store's name, with its domains when it has more than one storefront; past three, the first two
 * and a count.
 *
 * @example storeNameWithDomains(flipkart) // "Flipkart"
 * @example storeNameWithDomains(amazon) // "Amazon (amazon.in, amazon.com and 22 more country sites)"
 */
export function storeNameWithDomains(store: ShoppingStore): string {
  if (store.sites.length === 1) return store.name;
  const domains = store.sites.map(siteDomain);
  if (domains.length <= MAX_NAMED_DOMAINS) return `${store.name} (${formatList(domains, "and")})`;
  const more = domains.length - LEAD_DOMAINS;
  return `${store.name} (${domains.slice(0, LEAD_DOMAINS).join(", ")} and ${more} more country sites)`;
}

/**
 * The companies behind the stores, each once, for "not affiliated with …" notices.
 *
 * @example storeBrandsText("or") // "Amazon or Flipkart"
 */
export function storeBrandsText(join: ListJoin = "and", sites: readonly ShoppingSite[] = SHOPPING_SITES): string {
  return formatList([...new Set(sites.map((site) => site.brand))], join);
}

/**
 * Joins words the way the UI copy does.
 *
 * @example formatList(["a", "b", "c"], "or") // "a, b or c"
 */
export function formatList(items: readonly string[], join: ListJoin): string {
  const type = join === "and" ? "conjunction" : "disjunction";
  return new Intl.ListFormat(LIST_LOCALE, { type }).format(items);
}

const STORE_REGION_PREFIX = "Picky reads ";

/**
 * Shown when a store page has no product, which happens when a store sends visitors from elsewhere to a
 * country picker. Written for shoppers, so the extension shows it as is (see isStoreRegionMessage).
 *
 * @example storeRegionMessage("Best Buy", "US", "United States")
 * // "Picky reads Best Buy's US site. If Best Buy asks you to choose a country, choose United States, then try again."
 */
export function storeRegionMessage(storeLabel: string, siteName: string, country: string): string {
  return `${STORE_REGION_PREFIX}${storeLabel}'s ${siteName} site. If ${storeLabel} asks you to choose a country, choose ${country}, then try again.`;
}

/**
 * Whether a failure reason is a storeRegionMessage, written for shoppers.
 *
 * @example isStoreRegionMessage(storeRegionMessage("Best Buy", "US", "United States")) // true
 */
export function isStoreRegionMessage(reason: string): boolean {
  return reason.startsWith(STORE_REGION_PREFIX);
}
