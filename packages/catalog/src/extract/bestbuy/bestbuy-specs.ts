import { findFirst, type PageNode } from "../../page/page-node.ts";
import type { Spec, SpecGroup } from "../../product-snapshot.ts";
import { textOrNull } from "../../text/normalize-text.ts";
import { readEmbeddedJson } from "../shared/embedded-json.ts";
import { parseJsonLdNodes } from "../shared/json-ld-product.ts";
import { jsonAt, jsonList } from "../shared/json-path.ts";

const SPEC_GROUP_TITLE = "Specifications";
const PRODUCT_SCHEMA = 'script[id="product-schema"]';
// Best Buy's server-rendered Apollo state names the spec list; the JSON array follows this key.
const APOLLO_SPEC_GROUPS = '"specificationGroups"';
// The rendered "Specifications" block: each `li` holds a label div (with an info button) and a value div.
// Its other classes are hashed, so only these utility classes are stable.
const PAGE_ROW = "li";
const PAGE_LABEL = "div.flex.grow.basis-none";
const PAGE_VALUE = "div.grow.basis-none.text-3";

/**
 * Best Buy's specifications as one "Specifications" group, from the most complete place that has them:
 * the `additionalProperty` list of its JSON-LD product schema, then its server-rendered page state, then
 * the rows the page shows (only a few). Empty when none has any.
 *
 * @example extractBestBuySpecGroups(page) // [{ title: "Specifications", specs: [{ label: "Screen Size", value: "55 inches" }] }]
 */
export function extractBestBuySpecGroups(page: PageNode): SpecGroup[] {
  const readers = [productSchemaSpecs, apolloSpecs, pageRowSpecs];
  const specs = readers.map((read) => dedupeByLabel(read(page))).find((found) => found.length > 0) ?? [];
  return specs.length === 0 ? [] : [{ title: SPEC_GROUP_TITLE, specs }];
}

// JSON-LD `additionalProperty`: [{ name, value }], with values as text, numbers or booleans.
function productSchemaSpecs(page: PageNode): Spec[] {
  const script = findFirst(page, PRODUCT_SCHEMA);
  if (script === null) return [];
  const product = parseJsonLdNodes(script.text()).find(isProductNode);
  return jsonList(jsonAt(product, ["additionalProperty"])).flatMap((entry) =>
    spec(jsonAt(entry, ["name"]), jsonAt(entry, ["value"])),
  );
}

// Apollo state: specificationGroups[].specifications[] of { displayName, value }.
function apolloSpecs(page: PageNode): Spec[] {
  return jsonList(readEmbeddedJson(page, { marker: APOLLO_SPEC_GROUPS })).flatMap((group) =>
    jsonList(jsonAt(group, ["specifications"])).flatMap((entry) =>
      spec(jsonAt(entry, ["displayName"]), jsonAt(entry, ["value"])),
    ),
  );
}

function pageRowSpecs(page: PageNode): Spec[] {
  return page.findAll(PAGE_ROW).flatMap((row) => {
    const label = findFirst(row, PAGE_LABEL);
    const value = findFirst(row, PAGE_VALUE);
    return label === null || value === null ? [] : spec(labelWithoutButtons(label), value.text());
  });
}

// The label div also holds an info button, whose text is not part of the label.
function labelWithoutButtons(label: PageNode): string {
  return label
    .findAll("button")
    .map((button) => button.text())
    .filter((text) => text !== "")
    .reduce((rest, buttonText) => rest.replace(buttonText, ""), label.text());
}

function spec(label: unknown, value: unknown): Spec[] {
  const labelText = typeof label === "string" ? textOrNull(label) : null;
  const valueText = specValue(value);
  return labelText === null || valueText === null ? [] : [{ label: labelText, value: valueText }];
}

function specValue(value: unknown): string | null {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return typeof value === "string" ? textOrNull(value) : null;
}

function isProductNode(node: unknown): boolean {
  const type = jsonAt(node, ["@type"]);
  return type === "Product" || (Array.isArray(type) && type.includes("Product"));
}

function dedupeByLabel(specs: readonly Spec[]): Spec[] {
  const seen = new Set<string>();
  return specs.filter((entry) => !seen.has(entry.label) && seen.add(entry.label));
}
