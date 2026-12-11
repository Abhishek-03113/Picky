import { findFirst, type PageNode } from "../../page/page-node.ts";
import type { SpecGroup } from "../../product-snapshot.ts";
import { readSpecRows } from "../shared/spec-sections.ts";

// The "Item specifics" section across eBay's layouts, newest first.
const ITEM_SPECIFICS_SECTIONS = [
  '[data-testid="x-about-this-item"]',
  ".x-about-this-item",
  ".ux-layout-section--features",
  "#viTabs_0_is",
] as const;

// Shipping, delivery, returns and payments use the same label/value markup as item specifics; outside a
// known item-specifics section these modifiers keep them out.
const NOT_ITEM_SPECIFIC = ["shipping", "deliverto", "delivery", "returns", "payments", "locatedin"]
  .map((name) => `:not(.ux-labels-values--${name})`)
  .join("");

// One label/value pair: a column of eBay's current two-column layout (`.ux-layout-section-evo__col`), or a
// `.ux-labels-values` pair in older layouts. A layout row holds two pairs side by side, so pairs are read
// one by one; a pair matched both ways is kept once.
const ITEM_SPECIFIC_PAIRS = {
  row: `.ux-layout-section-evo__col, .ux-labels-values${NOT_ITEM_SPECIFIC}`,
  label: ".ux-labels-values__labels",
  value: ".ux-labels-values__values",
} as const;

/**
 * Reads eBay's "Item specifics" label/value pairs into one group; empty when there are none.
 *
 * @example extractEbaySpecGroups(page) // [{ title: "Item specifics", specs: [{ label: "Brand", value: "Apple" }] }]
 */
export function extractEbaySpecGroups(page: PageNode): SpecGroup[] {
  const section = ITEM_SPECIFICS_SECTIONS.map((selector) => findFirst(page, selector)).find((node) => node !== null);
  const seen = new Set<string>();
  const specs = readSpecRows(section ?? page, ITEM_SPECIFIC_PAIRS).filter(
    (spec) => !seen.has(spec.label) && seen.add(spec.label),
  );
  return specs.length === 0 ? [] : [{ title: "Item specifics", specs }];
}
