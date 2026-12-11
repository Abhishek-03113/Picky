import type { ShoppingSite } from "./shopping-site.ts";

const AMAZON_PRODUCT_PATHS = ["/dp/*", "/*/dp/*", "/gp/product/*", "/*/gp/product/*"] as const;

interface AmazonStorefront<Domain extends string> {
  /** Bare domain, also the stored source id, e.g. "amazon.in". */
  readonly domain: Domain;
  readonly currency: string;
  /** ASIN of a product on this storefront, for the example URL. */
  readonly exampleAsin: string;
  /** No captured page from this storefront yet: asked for on first use, like the other beta stores. */
  readonly beta?: true;
}

// A product sold on most storefronts under the same ASIN (Sony WH-1000XM5), for the beta storefronts'
// example URLs.
const GLOBAL_EXAMPLE_ASIN = "B09XS7JWHH";

// Amazon is one store with a storefront per country. Every storefront shares the name, page reader and
// product paths, so reading another country is one line here. The reader uses element ids, not words, so
// it reads any language; only India and the US have captured pages, the rest are beta.
const AMAZON_STOREFRONTS = [
  { domain: "amazon.in", currency: "INR", exampleAsin: "B0FQG1YHYR" },
  { domain: "amazon.com", currency: "USD", exampleAsin: "B08N5WRWNW" },
  { domain: "amazon.co.uk", currency: "GBP", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.ca", currency: "CAD", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.com.au", currency: "AUD", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.de", currency: "EUR", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.fr", currency: "EUR", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.it", currency: "EUR", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.es", currency: "EUR", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.nl", currency: "EUR", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.com.be", currency: "EUR", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.ie", currency: "EUR", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.se", currency: "SEK", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.pl", currency: "PLN", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.com.tr", currency: "TRY", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.ae", currency: "AED", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.sa", currency: "SAR", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.eg", currency: "EGP", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.co.za", currency: "ZAR", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.sg", currency: "SGD", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.co.jp", currency: "JPY", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.com.mx", currency: "MXN", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
  { domain: "amazon.com.br", currency: "BRL", exampleAsin: GLOBAL_EXAMPLE_ASIN, beta: true },
] as const satisfies readonly AmazonStorefront<string>[];

function amazonStorefront<Domain extends string>(storefront: AmazonStorefront<Domain>) {
  return {
    source: storefront.domain,
    label: "Amazon",
    brand: "Amazon",
    reader: "amazon",
    host: `www.${storefront.domain}`,
    productPaths: AMAZON_PRODUCT_PATHS,
    productPagesHint: "/dp/… pages",
    exampleUrl: `https://www.${storefront.domain}/dp/${storefront.exampleAsin}`,
    currency: storefront.currency,
    ...(storefront.beta ? { status: "beta" as const } : {}),
  } as const satisfies ShoppingSite<Domain>;
}

// The one list to edit when Picky learns a new store; docs/adding-a-site.md has the full checklist.
const SITE_LIST = [
  ...AMAZON_STOREFRONTS.map(amazonStorefront),
  {
    source: "flipkart.com",
    label: "Flipkart",
    brand: "Flipkart",
    reader: "flipkart",
    host: "www.flipkart.com",
    productPaths: ["/*/p/*"],
    productPagesHint: "/p/… pages",
    exampleUrl: "https://www.flipkart.com/apple-iphone-17-white-256-gb/p/itm68ad8410784c7?pid=MOBHQV9YAZYYWY8A",
    currency: "INR",
    searchUrl: "https://www.flipkart.com/search?q={query}",
  },
  // Beta stores, after the established ones so store lists show those first.
  {
    source: "walmart.com",
    label: "Walmart",
    brand: "Walmart",
    reader: "walmart",
    host: "www.walmart.com",
    productPaths: ["/ip/*"],
    productPagesHint: "/ip/… pages",
    exampleUrl: "https://www.walmart.com/ip/5074872077",
    currency: "USD",
    searchUrl: "https://www.walmart.com/search?q={query}",
    status: "beta",
  },
  {
    source: "target.com",
    label: "Target",
    brand: "Target",
    reader: "target",
    host: "www.target.com",
    productPaths: ["/p/*"],
    productPagesHint: "/p/… pages",
    exampleUrl: "https://www.target.com/p/-/A-54191097",
    currency: "USD",
    searchUrl: "https://www.target.com/s?searchTerm={query}",
    status: "beta",
  },
  {
    source: "bestbuy.com",
    label: "Best Buy",
    brand: "Best Buy",
    reader: "bestbuy",
    host: "www.bestbuy.com",
    productPaths: ["/site/*", "/product/*"],
    productPagesHint: "/site/….p pages",
    exampleUrl: "https://www.bestbuy.com/site/6418599.p?skuId=6418599",
    currency: "USD",
    searchUrl: "https://www.bestbuy.com/site/searchpage.jsp?st={query}",
    status: "beta",
  },
  {
    source: "ebay.com",
    label: "eBay",
    brand: "eBay",
    reader: "ebay",
    host: "www.ebay.com",
    productPaths: ["/itm/*"],
    productPagesHint: "/itm/… pages",
    exampleUrl: "https://www.ebay.com/itm/256123456789",
    currency: "USD",
    searchUrl: "https://www.ebay.com/sch/i.html?_nkw={query}",
    status: "beta",
  },
  {
    source: "etsy.com",
    label: "Etsy",
    brand: "Etsy",
    reader: "etsy",
    host: "www.etsy.com",
    // Regional pages put a locale first: /in-en/listing/…, /uk/listing/….
    productPaths: ["/listing/*", "/*/listing/*"],
    productPagesHint: "/listing/… pages",
    exampleUrl: "https://www.etsy.com/listing/1234567890",
    currency: "USD",
    searchUrl: "https://www.etsy.com/search?q={query}",
    status: "beta",
  },
  {
    source: "homedepot.com",
    label: "Home Depot",
    brand: "The Home Depot",
    reader: "homedepot",
    host: "www.homedepot.com",
    productPaths: ["/p/*"],
    productPagesHint: "/p/… pages",
    exampleUrl: "https://www.homedepot.com/p/312345678",
    currency: "USD",
    searchUrl: "https://www.homedepot.com/s/{query}",
    status: "beta",
  },
  {
    source: "lowes.com",
    label: "Lowe's",
    brand: "Lowe's",
    reader: "lowes",
    host: "www.lowes.com",
    productPaths: ["/pd/*"],
    productPagesHint: "/pd/… pages",
    exampleUrl: "https://www.lowes.com/pd/item/5013491",
    currency: "USD",
    searchUrl: "https://www.lowes.com/search?searchTerm={query}",
    status: "beta",
  },
  {
    source: "aliexpress.com",
    label: "AliExpress",
    brand: "AliExpress",
    reader: "aliexpress",
    host: "www.aliexpress.com",
    productPaths: ["/item/*"],
    productPagesHint: "/item/….html pages",
    exampleUrl: "https://www.aliexpress.com/item/1005006123456789.html",
    // Only for an amount the page shows with no currency at all; the reader takes the currency from the page.
    currency: "USD",
    searchUrl: "https://www.aliexpress.com/wholesale?SearchText={query}",
    status: "beta",
  },
  {
    source: "dollartree.com",
    label: "Dollar Tree",
    brand: "Dollar Tree",
    reader: "dollartree",
    host: "www.dollartree.com",
    // Product pages are /<slug>/<id> with an all-digit id; "/*/*" also matches category pages, so the link
    // check applies the same rule as the reader.
    productPaths: ["/*/*"],
    productPathRule: /^\/[^/]+\/\d+\/?$/,
    productPagesHint: "/<name>/<number> pages",
    exampleUrl: "https://www.dollartree.com/item/123456",
    currency: "USD",
    status: "beta",
  },
  {
    source: "dollargeneral.com",
    label: "Dollar General",
    brand: "Dollar General",
    reader: "dollargeneral",
    host: "www.dollargeneral.com",
    productPaths: ["/p/*"],
    productPagesHint: "/p/… pages",
    exampleUrl: "https://www.dollargeneral.com/p/item/044600322607",
    currency: "USD",
    status: "beta",
  },
] as const satisfies readonly ShoppingSite[];

/** Id of a storefront Picky reads, e.g. "amazon.in". Stored with every snapshot. */
export type ProductSource = (typeof SITE_LIST)[number]["source"];

/** Name of a page reader, e.g. "amazon": the key into src/extract/site-extractors.ts. */
export type SiteReader = (typeof SITE_LIST)[number]["reader"];

export type SupportedSite = ShoppingSite<ProductSource, SiteReader>;

/** Every storefront Picky reads, in display order (store filter, supported-site lists, copy). */
export const SHOPPING_SITES: readonly SupportedSite[] = SITE_LIST;

export const PRODUCT_SOURCES: readonly ProductSource[] = SHOPPING_SITES.map((site) => site.source);

const SITES_BY_SOURCE: ReadonlyMap<string, SupportedSite> = new Map(SHOPPING_SITES.map((site) => [site.source, site]));

/**
 * The registry entry for a source.
 *
 * @example shoppingSite("flipkart.com").label // "Flipkart"
 */
export function shoppingSite(source: ProductSource): SupportedSite {
  const site = SITES_BY_SOURCE.get(source);
  if (site === undefined) throw new RangeError(`Unknown product source "${source}"`);
  return site;
}

/**
 * Whether a string read from outside (an API reply, a stored row) names a store Picky reads.
 *
 * @example isProductSource("flipkart.com") // true
 * @example isProductSource("example.org") // false
 */
export function isProductSource(source: string): source is ProductSource {
  return SITES_BY_SOURCE.has(source);
}
