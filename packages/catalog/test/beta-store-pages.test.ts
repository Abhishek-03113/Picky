import { describe, expect, test } from "bun:test";
import { parseBestBuyProductUrl } from "../src/extract/bestbuy/bestbuy-url.ts";
import { extractProductSnapshot } from "../src/extract/extract-product.ts";
import { readJsonLdProduct } from "../src/extract/shared/json-ld-product.ts";
import { parseHtmlPage } from "../src/page/cheerio-page.ts";
import { wrapDomDocument } from "../src/page/dom-page.ts";
import { shoppingSite } from "../src/sites/shopping-sites.ts";
import { looksLikeProductLink } from "../src/sites/site-urls.ts";
import { domFromHtml } from "./support/dom-from-html.ts";

// Markup shaped like each beta store's real product pages, for the parts beta-store-readers.test.ts (plain
// JSON-LD) does not reach: page state, store widgets, and the quirks of each store's JSON-LD.

const CAPTURED_AT = new Date("2026-12-11T00:00:00Z");
const ldScript = (json: unknown) => `<script type="application/ld+json">${JSON.stringify(json)}</script>`;

describe("Walmart", () => {
  const url = "https://www.walmart.com/ip/onn-50-Class-4K-TV/5074872077?athbdg=L1600";
  const ld = ldScript({
    "@type": "Product",
    name: 'onn. 50" Class 4K UHD Smart TV',
    image: "https://i5.walmartimages.com/seo/onn-tv-front.jpeg",
    sku: "5074872077",
    offers: [{ "@type": "Offer", price: 228, priceCurrency: "USD", availability: "https://schema.org/InStock" }],
  });
  const nextData = (usItemId: string, name: string) =>
    `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
      props: {
        pageProps: {
          initialData: {
            data: {
              product: {
                usItemId,
                name,
                priceInfo: { currentPrice: { price: 228, currencyUnit: "USD" }, wasPrice: { price: 298 } },
                imageInfo: { allImages: [{ url: "https://i5/front.jpeg" }, { url: "https://i5/side.jpeg" }] },
              },
              idml: {
                specifications: [{ name: "Screen Size", value: "50 in" }],
                shortDescription: "<ul><li>4K Ultra HD</li><li>Roku built in</li></ul>",
              },
            },
          },
        },
      },
    })}</script>`;

  test("reads the whole gallery, was price, specs and bullets from page state for the item in the URL", () => {
    const page = parseHtmlPage(`<html><head>${ld}</head><body>${nextData("5074872077", "onn. TV")}</body></html>`);
    const snapshot = extractProductSnapshot(page, url, CAPTURED_AT);
    expect(snapshot).toMatchObject({
      externalId: "5074872077",
      url: "https://www.walmart.com/ip/5074872077",
      price: { amount: 228, currency: "USD" },
      listPrice: { amount: 298, currency: "USD" },
      images: ["https://i5/front.jpeg", "https://i5/side.jpeg"],
      specGroups: [{ title: "Specifications", specs: [{ label: "Screen Size", value: "50 in" }] }],
      highlights: [
        { heading: null, text: "4K Ultra HD" },
        { heading: null, text: "Roku built in" },
      ],
    });
  });

  test("ignores page state left over from the product the shopper opened first", () => {
    const page = parseHtmlPage(`<html><head>${ld}</head><body>${nextData("111", "Previous product")}</body></html>`);
    const snapshot = extractProductSnapshot(page, url, CAPTURED_AT);
    expect(snapshot).toMatchObject({
      title: 'onn. 50" Class 4K UHD Smart TV',
      listPrice: null,
      images: ["https://i5.walmartimages.com/seo/onn-tv-front.jpeg"],
      specGroups: [],
      highlights: [],
    });
  });
});

describe("Etsy", () => {
  const url = "https://www.etsy.com/in-en/listing/1234567890/handmade-mug?ref=hp";
  const page = parseHtmlPage(
    `<html><head>${ldScript({
      "@type": "Product",
      name: "Handmade Ceramic Mug",
      sku: "1234567890",
      gtin: "n/a",
      brand: { "@type": "Brand", name: "ClayStudio" },
      image: [
        {
          "@type": "ImageObject",
          contentURL: "https://i.etsystatic.com/1/r/il/abc/1/il_fullxfull.1_a.jpg",
          thumbnail: "https://i.etsystatic.com/1/r/il/abc/1/il_340x270.1_a.jpg",
        },
        { "@type": "ImageObject", contentURL: "https://i.etsystatic.com/1/r/il/abc/2/il_fullxfull.2_b.jpg" },
      ],
      offers: { "@type": "AggregateOffer", lowPrice: "24.00", highPrice: "30.00", priceCurrency: "USD" },
    })}</head><body></body></html>`,
  );

  test("reads every gallery image from JSON-LD ImageObjects written with contentURL", () => {
    expect(extractProductSnapshot(page, url, CAPTURED_AT).images).toEqual([
      "https://i.etsystatic.com/1/r/il/abc/1/il_fullxfull.1_a.jpg",
      "https://i.etsystatic.com/1/r/il/abc/2/il_fullxfull.2_b.jpg",
    ]);
  });

  test('reads a "n/a" GTIN as no GTIN', () => {
    expect(extractProductSnapshot(page, url, CAPTURED_AT).identifiers.gtin).toBeNull();
    expect(readJsonLdProduct(parseHtmlPage(ldScript({ "@type": "Product", gtin13: 190199246850 })))?.gtin).toBe(
      "190199246850",
    );
  });

  test("treats regional listing links as product links", () => {
    expect(looksLikeProductLink(url)).toBe(true);
    expect(looksLikeProductLink("https://www.etsy.com/listing/1234567890/handmade-mug")).toBe(true);
    expect(looksLikeProductLink("https://www.etsy.com/in-en/shop/ClayStudio")).toBe(false);
  });
});

describe("eBay item specifics", () => {
  const pair = (name: string, label: string, value: string) =>
    `<dl class="ux-labels-values ux-labels-values--${name}"><dt class="ux-labels-values__labels"><span class="ux-textspans">${label}</span></dt><dd class="ux-labels-values__values"><span class="ux-textspans">${value}</span></dd></dl>`;
  const shipping = `<div class="d-shipping-minview">${pair("shipping", "Shipping:", "US $5.00 Standard")}${pair("returns", "Returns:", "30 days")}</div>`;
  const specifics = `<div class="ux-layout-section-evo__item"><div class="ux-layout-section-evo__row">${pair("condition", "Condition", "New")}${pair("brand", "Brand", "Apple")}</div><div class="ux-layout-section-evo__row">${pair("model", "Model", "iPhone 13")}</div></div>`;
  const ld = ldScript({
    "@type": "Product",
    name: "Apple iPhone 13",
    offers: { price: "349.99", priceCurrency: "USD" },
  });
  const url = "https://www.ebay.com/itm/apple-iphone-13/256123456789?hash=x";

  test("reads both pairs of each two-column row, and only from the item specifics section", () => {
    const page = parseHtmlPage(
      `<html><head>${ld}</head><body>${shipping}<div data-testid="x-about-this-item">${specifics}</div></body></html>`,
    );
    expect(extractProductSnapshot(page, url, CAPTURED_AT).specGroups).toEqual([
      {
        title: "Item specifics",
        specs: [
          { label: "Condition", value: "New" },
          { label: "Brand", value: "Apple" },
          { label: "Model", value: "iPhone 13" },
        ],
      },
    ]);
  });

  test("leaves shipping and returns out when the section has another layout", () => {
    const page = wrapDomDocument(domFromHtml(`<html><head>${ld}</head><body>${shipping}${specifics}</body></html>`));
    const labels = extractProductSnapshot(page, url, CAPTURED_AT).specGroups.flatMap((group) =>
      group.specs.map((spec) => spec.label),
    );
    expect(labels).toEqual(["Condition", "Brand", "Model"]);
  });
});

describe("parseBestBuyProductUrl", () => {
  const bestBuy = shoppingSite("bestbuy.com");

  test("reads the newer product links, with or without the variant's SKU", () => {
    expect(
      parseBestBuyProductUrl("https://www.bestbuy.com/product/sony-wh1000xm5/JJGCQXPK6R?intl=nosplash", bestBuy),
    ).toEqual({
      productId: "JJGCQXPK6R",
      canonicalUrl: "https://www.bestbuy.com/product/sony-wh1000xm5/JJGCQXPK6R",
    });
    expect(
      parseBestBuyProductUrl("https://www.bestbuy.com/product/sony-wh1000xm5/JJGCQXPK6R/sku/6505727", bestBuy),
    ).toEqual({
      productId: "JJGCQXPK6R",
      canonicalUrl: "https://www.bestbuy.com/product/sony-wh1000xm5/JJGCQXPK6R/sku/6505727",
    });
  });

  test("still reads the classic /site/ links", () => {
    expect(
      parseBestBuyProductUrl("https://www.bestbuy.com/site/some-tv/6535281.p?skuId=6535281&ref=x", bestBuy),
    ).toEqual({
      productId: "6535281",
      canonicalUrl: "https://www.bestbuy.com/site/6535281.p?skuId=6535281",
    });
  });
});
