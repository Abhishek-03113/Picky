import { parseMoney } from "../../money/parse-money.ts";
import { findFirst, firstText, type PageNode } from "../../page/page-node.ts";
import type { Money, Spec, SpecGroup } from "../../product-snapshot.ts";
import { textOrNull } from "../../text/normalize-text.ts";
import { namedSource, type LayeredSource } from "../shared/layered-reader.ts";
import { mergeSpecGroupsByTitle } from "../shared/spec-sections.ts";

const TITLE_SELECTORS = ['h1[data-test="product-title"]', '[data-test="product-title"]'] as const;
const PRICE_SELECTORS = ['span[data-test="product-price"]'] as const;
// The newer price layout: a row of text inserts, "$15.99", then "reg" and "$19.99" when on sale.
const PRICE_ROW = 'div[data-test="price-cdui-row"]';
const PRICE_INSERT = (index: number) => `[data-test="text-quill-insert-${index}"]`;
const REGULAR_PRICE_LABEL = /^reg\b/i;
const SPECIFICATIONS = '[data-test="item-details-specifications"]';
const TRAILING_COLON = /\s*:\s*$/;
const LEADING_COLON = /^\s*:\s*/;

/**
 * Title, price and regular price as Target renders them (`data-test` hooks): the price tag, else the first
 * price row of the newer layout, whose regular price follows a "reg" insert. `currency` is used for prices
 * without a symbol; a "$15.00 - $20.00" range reads as its low end.
 *
 * @example targetDomSource("USD")(page, ref) // { title: "Apple AirPods Pro", price: { amount: 199.99, currency: "USD" } }
 */
export function targetDomSource(currency: string): LayeredSource {
  return namedSource("target-dom", (page) => {
    const row = findFirst(page, PRICE_ROW);
    const rowText = (index: number) => (row === null ? null : firstText(row, [PRICE_INSERT(index)]));
    const onSale = REGULAR_PRICE_LABEL.test(rowText(1) ?? "");
    return {
      title: firstText(page, TITLE_SELECTORS) ?? undefined,
      price: money(firstText(page, PRICE_SELECTORS) ?? rowText(0), currency),
      listPrice: onSale ? money(rowText(2), currency) : undefined,
    };
  });
}

function money(text: string | null, currency: string): Money | undefined {
  return (text === null ? null : parseMoney(text, currency)) ?? undefined;
}

/**
 * The "Specifications" block of Target's item details, when the shopper has opened it, as one group: each row is a `div` holding
 * `<b>Label:</b> value`. Wrapper divs (several labels) and rows without a value are skipped; [] when the
 * block is missing.
 *
 * @example readTargetSpecGroups(page) // [{ title: "Specifications", specs: [{ label: "Dimensions (Overall)", value: "4 Inches" }] }]
 */
export function readTargetSpecGroups(page: PageNode): SpecGroup[] {
  const block = findFirst(page, SPECIFICATIONS);
  if (block === null) return [];
  const specs = block
    .findAll("div")
    .map(readTargetSpecRow)
    .filter((spec): spec is Spec => spec !== null);
  return mergeSpecGroupsByTitle([{ title: "Specifications", specs }]);
}

/**
 * One `<div><b>Label:</b> value</div>` row, or null when the div is not exactly one labelled row.
 *
 * @example readTargetSpecRow(div) // { label: "Material", value: "Plastic" }
 */
export function readTargetSpecRow(row: PageNode): Spec | null {
  const labels = row.findAll("b");
  if (labels.length !== 1) return null;
  const labelText = labels[0]?.text() ?? "";
  const rowText = row.text();
  if (labelText === "" || !rowText.startsWith(labelText)) return null;
  const label = textOrNull(labelText.replace(TRAILING_COLON, ""));
  const value = textOrNull(rowText.slice(labelText.length).replace(LEADING_COLON, ""));
  return label === null || value === null ? null : { label, value };
}
