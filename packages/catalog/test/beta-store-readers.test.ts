import { describe, expect, test } from "bun:test";
import { extractProductSnapshot } from "../src/extract/extract-product.ts";
import { parseHtmlPage } from "../src/page/cheerio-page.ts";
import { ProductSnapshotSchema } from "../src/product-snapshot-schema.ts";
import { SHOPPING_SITES } from "../src/sites/shopping-sites.ts";
import { isBetaStore, shoppingStores } from "../src/sites/shopping-stores.ts";

// Beta stores have no captured page yet (page-fixtures.test.ts exempts them), so this checks the one thing
// every store page carries, schema.org JSON-LD, reads into the same snapshot shape as the established
// stores: the store's own source and id, a canonical URL, title, brand, price in the store's currency.
// Amazon's beta storefronts share the captured Amazon reader; amazon-storefronts.test.ts covers them.
const BETA_SITES = SHOPPING_SITES.filter((site) => site.status === "beta" && site.reader !== "amazon");

function productPage(name: string, currency: string): string {
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    brand: { "@type": "Brand", name: "Acme" },
    image: ["https://images.example/kettle.jpg"],
    offers: { "@type": "Offer", price: "49.99", priceCurrency: currency, availability: "https://schema.org/InStock" },
  };
  return `<html><head><title>${name}</title><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body><h1>${name}</h1></body></html>`;
}

test("every beta store in the registry is covered here", () => {
  expect(BETA_SITES.map((site) => site.source)).toEqual([
    "walmart.com",
    "target.com",
    "bestbuy.com",
    "ebay.com",
    "etsy.com",
  ]);
});

test("store lists tag exactly the beta stores; Amazon, with no beta storefront, is not one", () => {
  const tagged = shoppingStores()
    .filter(isBetaStore)
    .map((store) => store.name);
  expect(tagged).toEqual(["Walmart", "Target", "Best Buy", "eBay", "Etsy"]);
});

describe.each(BETA_SITES.map((site) => [site.label, site] as const))("%s product page", (_label, site) => {
  const snapshot = extractProductSnapshot(
    parseHtmlPage(productPage("Acme Electric Kettle", site.currency)),
    site.exampleUrl,
    new Date("2026-12-05T00:00:00Z"),
  );

  test("reads into the store's own source, id and canonical URL", () => {
    expect(snapshot.source).toBe(site.source);
    expect(snapshot.externalId).not.toBe("");
    expect(snapshot.url.startsWith(`https://${site.host}/`)).toBe(true);
  });

  test("reads title, brand and price in the store's currency, like the established stores", () => {
    expect(snapshot).toMatchObject({
      title: "Acme Electric Kettle",
      brand: "Acme",
      price: { amount: 49.99, currency: site.currency },
    });
    expect(snapshot.images.length).toBeGreaterThan(0);
  });

  test("passes the snapshot schema the API checks on save", () => {
    expect(ProductSnapshotSchema.safeParse(snapshot).success).toBe(true);
  });
});
