import { describe, expect, test } from "bun:test";
import { parseJsonLdNodes, readJsonLdProduct } from "../src/extract/shared/json-ld-product.ts";
import { parseHtmlPage } from "../src/page/cheerio-page.ts";

const ldScript = (json: unknown) => `<script type="application/ld+json">${JSON.stringify(json)}</script>`;

describe("readJsonLdProduct", () => {
  test("normalises a Flipkart-style product (array, brand object, single offer)", () => {
    const page = parseHtmlPage(
      ldScript([
        {
          "@type": "Product",
          name: "Phone",
          sku: "MOB1",
          image: ["https://i/1.jpg"],
          brand: { name: "APPLE" },
          aggregateRating: { ratingValue: 4.6, ratingCount: 28430 },
          offers: { price: 84999, priceCurrency: "INR", availability: "https://schema.org/InStock" },
        },
      ]),
    );
    expect(readJsonLdProduct(page)).toEqual({
      name: "Phone",
      sku: "MOB1",
      brand: "APPLE",
      images: ["https://i/1.jpg"],
      price: { amount: 84999, currency: "INR" },
      availability: "In stock",
      rating: { average: 4.6, count: 28430 },
      gtin: null,
      mpn: null,
      model: null,
      caseQuantity: null,
    });
  });

  test("takes the rating count from reviewCount when the store sends no ratingCount", () => {
    const page = parseHtmlPage(
      ldScript({ "@type": "Product", name: "Kettle", aggregateRating: { ratingValue: "4.6", reviewCount: "1284" } }),
    );
    expect(readJsonLdProduct(page)?.rating).toEqual({ average: 4.6, count: 1284 });
  });

  test("finds the Product inside @graph, skipping other types and coercing strings", () => {
    const page = parseHtmlPage(
      ldScript({
        "@graph": [
          { "@type": "BreadcrumbList" },
          {
            "@type": ["Product"],
            name: "Kettle",
            image: "https://i/k.jpg",
            brand: "Acme",
            offers: [{ price: "999", priceCurrency: "INR" }],
          },
        ],
      }),
    );
    expect(readJsonLdProduct(page)).toMatchObject({
      name: "Kettle",
      brand: "Acme",
      images: ["https://i/k.jpg"],
      price: { amount: 999, currency: "INR" },
      rating: null,
    });
  });

  test("a field with an unexpected shape reads as absent instead of hiding the product", () => {
    const page = parseHtmlPage(
      ldScript({
        "@type": "Product",
        name: "ASUS Chromebook CM15",
        sku: 5074872077,
        brand: { "@type": "Brand", logo: "https://i/logo.png" },
        image: ["https://i/1.jpg", { "@type": "ImageObject" }],
        aggregateRating: { ratingValue: null },
        offers: [
          { "@type": "Offer", price: { value: 1 } },
          { price: "219.00", priceCurrency: "USD" },
        ],
      }),
    );
    expect(readJsonLdProduct(page)).toMatchObject({
      name: "ASUS Chromebook CM15",
      sku: "5074872077",
      brand: null,
      images: ["https://i/1.jpg"],
      price: { amount: 219, currency: "USD" },
      rating: null,
    });
  });

  test("returns null without a Product block", () => {
    expect(readJsonLdProduct(parseHtmlPage(ldScript({ "@type": "Organization" })))).toBeNull();
    expect(readJsonLdProduct(parseHtmlPage("<p></p>"))).toBeNull();
  });
});

describe("parseJsonLdNodes", () => {
  test("yields no nodes for malformed JSON", () => {
    expect(parseJsonLdNodes("{nope")).toEqual([]);
  });
});
