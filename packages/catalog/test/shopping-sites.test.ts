import { describe, expect, test } from "bun:test";
import { findSiteExtractor } from "../src/extract/extract-product.ts";
import { SITE_EXTRACTORS } from "../src/extract/site-extractors.ts";
import { PRODUCT_SOURCES, SHOPPING_SITES, shoppingSite, type ProductSource } from "../src/sites/shopping-sites.ts";
import {
  formatList,
  storeBrandsText,
  storeNameWithDomains,
  storeNamesWithDomains,
  supportedDomainsText,
  supportedStoresText,
} from "../src/sites/site-copy.ts";
import type { ShoppingSite } from "../src/sites/shopping-site.ts";
import { shoppingStores } from "../src/sites/shopping-stores.ts";
import {
  looksLikeProductLink,
  productLinkPatterns,
  siteForUrl,
  siteHostPermissions,
  siteHosts,
} from "../src/sites/site-urls.ts";

// Guards every registry entry, so a new site that is half set up fails here with a pointed message.
describe.each(SHOPPING_SITES.map((site) => [site.source, site] as const))("registry entry %s", (_source, site) => {
  test("has a reader, and the reader owns the example URL", () => {
    expect(findSiteExtractor(site.exampleUrl)?.source).toBe(site.source);
  });

  test("the example URL passes the cheap product-link check", () => {
    expect(looksLikeProductLink(site.exampleUrl)).toBe(true);
  });

  test("host, paths and search URL are well formed", () => {
    expect(site.host).toMatch(/^[a-z0-9.-]+$/);
    expect(new URL(site.exampleUrl).hostname).toBe(site.host);
    for (const path of site.productPaths) expect(path).toStartWith("/");
    if (site.searchUrl !== undefined) expect(site.searchUrl).toContain("{query}");
    expect(site.currency).toMatch(/^[A-Z]{3}$/);
  });
});

describe("SHOPPING_SITES", () => {
  test("sources and hosts are unique, and the extractors follow registry order", () => {
    expect(new Set(PRODUCT_SOURCES).size).toBe(PRODUCT_SOURCES.length);
    const hosts = SHOPPING_SITES.flatMap(siteHosts);
    expect(new Set(hosts).size).toBe(hosts.length);
    expect(SITE_EXTRACTORS.map((extractor) => extractor.source)).toEqual([...PRODUCT_SOURCES]);
  });

  test("Amazon is one store: storefronts share name and reader, keep their own id, host and currency", () => {
    const amazon = SHOPPING_SITES.filter((site) => site.reader === "amazon");
    expect(amazon).toHaveLength(23);
    expect(amazon.slice(0, 3).map((site) => site.source)).toEqual(["amazon.in", "amazon.com", "amazon.co.uk"]);
    expect(new Set(amazon.map((site) => site.label))).toEqual(new Set(["Amazon"]));
    expect(shoppingSite("amazon.co.uk").currency).toBe("GBP");
    expect(shoppingSite("amazon.de").currency).toBe("EUR");
    expect(shoppingSite("amazon.co.jp").currency).toBe("JPY");
    expect(findSiteExtractor("https://www.amazon.com/dp/B08N5WRWNW")?.source).toBe("amazon.com");
    expect(findSiteExtractor("https://amazon.in/dp/B0FQG1YHYR")?.source).toBe("amazon.in");
    expect(findSiteExtractor("https://www.amazon.co.uk/Sony/dp/B09XS7JWHH/ref=x")?.source).toBe("amazon.co.uk");
    expect(findSiteExtractor("https://www.amazon.com.br/dp/B09XS7JWHH")?.source).toBe("amazon.com.br");
  });

  test("India and the US are the captured Amazon storefronts; every other one is beta", () => {
    const amazon = SHOPPING_SITES.filter((site) => site.reader === "amazon");
    expect(amazon.filter((site) => site.status !== "beta").map((site) => site.source)).toEqual([
      "amazon.in",
      "amazon.com",
    ]);
  });

  test("shoppingStores groups storefronts by store name, in registry order", () => {
    const stores = shoppingStores();
    expect(stores.map((store) => store.name)).toEqual([
      "Amazon",
      "Flipkart",
      "Walmart",
      "Target",
      "Best Buy",
      "eBay",
      "Etsy",
    ]);
    expect(stores[0]?.sites).toHaveLength(23);
  });

  test("shoppingSite looks a source up and refuses unknown ones", () => {
    expect(shoppingSite("amazon.com").currency).toBe("USD");
    expect(() => shoppingSite("amazon.cn" as ProductSource)).toThrow('Unknown product source "amazon.cn"');
  });
});

describe("site URLs", () => {
  test("siteForUrl matches canonical and bare hosts only", () => {
    expect(siteForUrl("https://amazon.com/s?k=x")?.source).toBe("amazon.com");
    expect(siteForUrl("https://www.flipkart.com/")?.source).toBe("flipkart.com");
    expect(siteForUrl("https://www.amazon.co.uk/dp/B08N5WRWNW")?.source).toBe("amazon.co.uk");
    expect(siteForUrl("https://www.amazon.cn/dp/B08N5WRWNW")).toBeNull();
    expect(siteForUrl("not a url")).toBeNull();
  });

  test("Chrome patterns come from each site's host and product paths", () => {
    const permissions = siteHostPermissions();
    expect(permissions.slice(0, 3)).toEqual([
      "https://www.amazon.in/*",
      "https://www.amazon.com/*",
      "https://www.amazon.co.uk/*",
    ]);
    expect(permissions.slice(-6)).toEqual([
      "https://www.flipkart.com/*",
      "https://www.walmart.com/*",
      "https://www.target.com/*",
      "https://www.bestbuy.com/*",
      "https://www.ebay.com/*",
      "https://www.etsy.com/*",
    ]);
    expect(productLinkPatterns()).toContain("https://www.amazon.com/*/gp/product/*");
    expect(productLinkPatterns()).toContain("https://www.flipkart.com/*/p/*");
  });

  test("looksLikeProductLink follows the product paths, on https and known hosts only", () => {
    expect(looksLikeProductLink("https://amazon.in/x/dp/B0FQG1YHYR")).toBe(true);
    expect(looksLikeProductLink("https://www.amazon.com/gp/product/B08N5WRWNW?th=1")).toBe(true);
    expect(looksLikeProductLink("https://www.flipkart.com/phone/p/itm1?pid=MOB1")).toBe(true);
    expect(looksLikeProductLink("https://www.amazon.in/s?k=dp")).toBe(false);
    expect(looksLikeProductLink("http://www.amazon.in/dp/B0FQG1YHYR")).toBe(false);
    expect(looksLikeProductLink("https://evil.test/dp/B0FQG1YHYR")).toBe(false);
  });
});

describe("site copy", () => {
  test("lists every store, and every company once", () => {
    expect(supportedStoresText()).toBe("Amazon, Flipkart, Walmart, Target, Best Buy, eBay and Etsy");
    expect(supportedStoresText("or")).toBe("Amazon, Flipkart, Walmart, Target, Best Buy, eBay or Etsy");
    expect(storeBrandsText("or")).toBe("Amazon, Flipkart, Walmart, Target, Best Buy, eBay or Etsy");
  });

  test("names Amazon's domains where copy must say exactly where Picky works", () => {
    expect(supportedDomainsText()).toBe(
      "Amazon (amazon.in, amazon.com and 21 more country sites), Flipkart, Walmart, Target, Best Buy, eBay and Etsy",
    );
    expect(storeNamesWithDomains()).toEqual([
      "Amazon (amazon.in, amazon.com and 21 more country sites)",
      "Flipkart",
      "Walmart",
      "Target",
      "Best Buy",
      "eBay",
      "Etsy",
    ]);
  });

  test("a store with up to three storefronts names every domain", () => {
    const [amazonIn, amazonCom, amazonUk] = SHOPPING_SITES;
    const store = (sites: ShoppingSite[]) => ({ name: "Amazon", sites });
    expect(storeNameWithDomains(store([amazonIn!, amazonCom!]))).toBe("Amazon (amazon.in and amazon.com)");
    expect(storeNameWithDomains(store([amazonIn!, amazonCom!, amazonUk!]))).toBe(
      "Amazon (amazon.in, amazon.com and amazon.co.uk)",
    );
  });

  test("formatList handles short lists", () => {
    expect(formatList(["a"], "and")).toBe("a");
    expect(formatList(["a", "b"], "or")).toBe("a or b");
  });
});
