import type { PageNode } from "../../page/page-node.ts";
import type { Highlight, Spec, SpecGroup } from "../../product-snapshot.ts";
import { readEmbeddedJson } from "../shared/embedded-json.ts";
import { htmlToText } from "../shared/html-text.ts";
import type { ProductUrlRef } from "../shared/json-ld-extractor.ts";
import { jsonAt, jsonList, jsonNumber, jsonText } from "../shared/json-path.ts";
import { namedSource, type LayeredFields, type LayeredSource } from "../shared/layered-reader.ts";

// The query whose result lays out the product page; other dehydrated queries are for other widgets.
const LAYOUT_QUERY_PREFIX = "platform/domain-cdui-orchestrations/fetch-cdui-layout-v1";
const PRODUCT_IN_MODULE = ["module_data", "data", "product"] as const;
const LABEL_END = /<\/b>/i;
const TRAILING_COLON = /\s*:\s*$/;
const GTIN_DIGITS = /^\d{8,14}$/;

/**
 * The product in Target's page state (`__NEXT_DATA__`): the layout query's data-source module that carries
 * `product.item.product_description`. Found by key, not position, since module order changes. Undefined
 * when absent, or when its `tcin` names another product than the URL (Target moves between products
 * without reloading, and `__NEXT_DATA__` keeps the first one).
 *
 * @example jsonAt(targetProductState(page, "54191097"), ["item", "product_description", "title"]) // "AirPods Pro"
 */
export function targetProductState(page: PageNode, tcin: string): unknown {
  const queries = jsonList(
    jsonAt(readEmbeddedJson(page, { scriptId: "__NEXT_DATA__" }), ["props", "dehydratedState", "queries"]),
  );
  const product = queries
    .filter(isLayoutQuery)
    .flatMap((query) => jsonList(jsonAt(query, ["state", "data", "data", "data_source_modules"])))
    .map((module) => jsonAt(module, PRODUCT_IN_MODULE))
    .find((candidate) => jsonAt(candidate, ["item", "product_description"]) !== undefined);
  const stateTcin = jsonAt(product, ["tcin"]);
  const otherProduct = stateTcin !== undefined && String(stateTcin) !== tcin;
  return otherProduct ? undefined : product;
}

/**
 * Brand, barcode, rating and the image gallery from Target's page state (it has no availability).
 *
 * @example targetStateSource(page, ref) // { brand: "Apple", gtin: "194253397199", rating: { average: 4.6, count: 1284 }, images: ["https://…"] }
 */
export const targetStateSource: LayeredSource = namedSource("target-next-data", (page, ref) => {
  const product = targetProductState(page, ref.productId);
  return product === undefined ? null : targetProductFields(product);
});

function targetProductFields(product: unknown): Partial<LayeredFields> {
  const rating = jsonAt(product, ["ratings_and_reviews", "statistics", "rating"]);
  const average = jsonNumber(jsonAt(rating, ["average"]));
  const imageInfo = jsonAt(product, ["item", "enrichment", "image_info"]);
  const images = [jsonAt(imageInfo, ["primary_image"]), ...jsonList(jsonAt(imageInfo, ["alternate_images"]))]
    .map((image) => jsonText(jsonAt(image, ["url"])))
    .filter((url): url is string => url !== undefined);
  return {
    brand: jsonText(jsonAt(product, ["item", "primary_brand", "name"])),
    gtin: barcode(jsonAt(product, ["item", "primary_barcode"])),
    rating: average === undefined ? undefined : { average, count: jsonNumber(jsonAt(rating, ["count"])) ?? 0 },
    images,
  };
}

/**
 * Target's specifications from page state as one "Specifications" group: each bullet description is an
 * HTML string such as "<B>Weight:</B> .1 Pounds". [] when the page state has none.
 *
 * @example readTargetStateSpecGroups(page, ref) // [{ title: "Specifications", specs: [{ label: "Weight", value: ".1 Pounds" }] }]
 */
export function readTargetStateSpecGroups(page: PageNode, ref: ProductUrlRef): SpecGroup[] {
  const specs = jsonList(jsonAt(targetDescription(page, ref), ["bullet_descriptions"]))
    .map(bulletSpec)
    .filter((spec): spec is Spec => spec !== null);
  return specs.length === 0 ? [] : [{ title: "Specifications", specs }];
}

/**
 * Target's "Highlights" bullets from page state (`product_description.soft_bullets.bullets`); [] when absent.
 *
 * @example readTargetHighlights(page, ref) // [{ heading: null, text: "Active Noise Cancellation" }]
 */
export function readTargetHighlights(page: PageNode, ref: ProductUrlRef): Highlight[] {
  return jsonList(jsonAt(targetDescription(page, ref), ["soft_bullets", "bullets"]))
    .map((bullet) => htmlToText(jsonText(bullet) ?? ""))
    .filter((text) => text !== "")
    .map((text) => ({ heading: null, text }));
}

function targetDescription(page: PageNode, ref: ProductUrlRef): unknown {
  return jsonAt(targetProductState(page, ref.productId), ["item", "product_description"]);
}

// A GTIN is 8 to 14 digits; anything else in the barcode field is not one.
function barcode(value: unknown): string | undefined {
  const code = typeof value === "number" && Number.isSafeInteger(value) ? String(value) : jsonText(value);
  return code !== undefined && GTIN_DIGITS.test(code) ? code : undefined;
}

// The query key is an array whose first entry names the query; accept a plain string too.
function isLayoutQuery(query: unknown): boolean {
  const key = jsonAt(query, ["queryKey"]);
  const name = Array.isArray(key) ? key[0] : key;
  return typeof name === "string" && name.startsWith(LAYOUT_QUERY_PREFIX);
}

function bulletSpec(bullet: unknown): Spec | null {
  const html = jsonText(bullet);
  const labelEnd = html === undefined ? null : LABEL_END.exec(html);
  if (html === undefined || labelEnd === null) return null;
  const label = htmlToText(html.slice(0, labelEnd.index)).replace(TRAILING_COLON, "");
  const value = htmlToText(html.slice(labelEnd.index + labelEnd[0].length));
  return label === "" || value === "" ? null : { label, value };
}
