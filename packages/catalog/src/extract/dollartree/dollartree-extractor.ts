import { formatMoney } from "../../present/money-format.ts";
import type { PageNode } from "../../page/page-node.ts";
import type { Money, SpecGroup } from "../../product-snapshot.ts";
import type { SupportedSite } from "../../sites/shopping-sites.ts";
import { readJsonLdProduct } from "../shared/json-ld-product.ts";
import { createLayeredExtractor, jsonLdSource, metaSource, namedSource } from "../shared/layered-reader.ts";
import type { SiteExtractor } from "../site-extractor.ts";
import { parseDollarTreeProductUrl } from "./dollartree-url.ts";

/** A case-pack offer: the price of the case and how many units it holds. */
interface CasePack {
  casePrice: Money;
  units: number;
}

/**
 * The case Dollar Tree sells a product in, from the JSON-LD offer's `priceSpecification.referenceQuantity`
 * (Dollar Tree writes `{"Value":"30","unitText":"C62"}`);
 * null when the offer is for a single unit or has no price.
 *
 * @example dollarTreeCasePack(page) // { casePrice: { amount: 30, currency: "USD" }, units: 24 }
 */
export function dollarTreeCasePack(page: PageNode): CasePack | null {
  const product = readJsonLdProduct(page);
  const units = product?.caseQuantity ?? null;
  if (product?.price == null || units === null || !Number.isInteger(units) || units <= 1) return null;
  return { casePrice: product.price, units };
}

/**
 * Case size as shoppers read it, e.g. "Case of 24".
 *
 * @example caseLabel(24) // "Case of 24"
 */
export function caseLabel(units: number): string {
  return `Case of ${units}`;
}

// First, so a case-pack product shows its unit price rather than the price of the whole case.
const unitPriceSource = namedSource("dollartree-unit-price", (page) => {
  const pack = dollarTreeCasePack(page);
  if (pack === null) return null;
  const amount = Math.round((pack.casePrice.amount / pack.units) * 100) / 100;
  return { price: { amount, currency: pack.casePrice.currency } };
});

// Dollar Tree's og:title is an unfilled translation key on product pages; it is never the product's name.
const UNFILLED_OG_TITLE = "ns.productsocialmetatags:resources.openGraphTitle";

const dollarTreeMetaSource = namedSource("meta", (page, ref) => {
  const fields = metaSource(page, ref);
  if (fields?.title !== UNFILLED_OG_TITLE) return fields;
  return { ...fields, title: undefined };
});

function readCaseSpecGroups(page: PageNode): SpecGroup[] {
  const pack = dollarTreeCasePack(page);
  if (pack === null) return [];
  return [
    {
      title: "Pack",
      specs: [
        { label: "Sold as", value: caseLabel(pack.units) },
        { label: "Case price", value: formatMoney(pack.casePrice) },
      ],
    },
  ];
}

/**
 * Dollar Tree product pages (beta: no captured page yet): JSON-LD, then the meta tags. Dollar Tree
 * sells by the case online, so a case-pack product reads with its unit price, "Case of N" as its variant,
 * and the case price in a "Pack" section.
 *
 * @example createDollarTreeExtractor(shoppingSite("dollartree.com")).extract(page, url, new Date()).variant // "Case of 24"
 */
export function createDollarTreeExtractor(site: SupportedSite): SiteExtractor {
  return createLayeredExtractor(site, {
    parseProductUrl: parseDollarTreeProductUrl,
    sources: [unitPriceSource, jsonLdSource, dollarTreeMetaSource],
    readSpecGroups: readCaseSpecGroups,
    readVariant: (page) => {
      const pack = dollarTreeCasePack(page);
      return pack === null ? null : caseLabel(pack.units);
    },
  });
}
