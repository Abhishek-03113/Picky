import type { PageNode } from "../../page/page-node.ts";
import type { Money } from "../../product-snapshot.ts";
import { readEmbeddedJson } from "../shared/embedded-json.ts";
import { jsonAt, jsonNumber } from "../shared/json-path.ts";

// `window.__APOLLO_STATE__ = {...}` in an inline script. An isolated content script cannot see the global,
// so the state is read from the script text.
const APOLLO_STATE_MARKER = "__APOLLO_STATE__";
// Apollo keys a field read with arguments by its name and arguments, e.g. `pricing({"storeId":"121"})`.
const PRICING_FIELD = "pricing(";
const FULFILLMENT_FIELD = "fulfillment(";

/** What Home Depot's Apollo state says about one item's price and stock. */
export interface HomeDepotItemState {
  /** The struck-through "was" price, only when it is above the selling price. */
  listPrice: Money | undefined;
  availability: string | undefined;
}

/**
 * The list price and availability of the item the URL names, from Home Depot's Apollo state
 * (`base-catalog-<itemId>`). Undefined when the page has no state for that item.
 *
 * @example homeDepotItemState(page, "325479354", "USD") // { listPrice: { amount: 199, currency: "USD" }, availability: "In stock" }
 */
export function homeDepotItemState(page: PageNode, itemId: string, currency: string): HomeDepotItemState | undefined {
  const state = readEmbeddedJson(page, { marker: APOLLO_STATE_MARKER });
  const item = resolve(state, jsonAt(state, [`base-catalog-${itemId}`]));
  if (item === undefined) return undefined;
  const pricing = resolve(state, fieldWithArguments(item, PRICING_FIELD));
  return {
    listPrice: listPrice(pricing, currency),
    availability: availability(state, item),
  };
}

function listPrice(pricing: unknown, currency: string): Money | undefined {
  const original = jsonNumber(jsonAt(pricing, ["original"]));
  const selling = jsonNumber(jsonAt(pricing, ["value"]));
  if (original === undefined || selling === undefined || original <= selling) return undefined;
  return { amount: original, currency };
}

// Discontinued first; then whether any fulfillment option has stock; then whether the item can be bought.
function availability(state: unknown, item: unknown): string | undefined {
  const availabilityType = resolve(state, jsonAt(item, ["availabilityType"]));
  if (jsonAt(availabilityType, ["discontinued"]) === true) return "Discontinued";
  const stock = stockFlags(resolve(state, fieldWithArguments(item, FULFILLMENT_FIELD)));
  if (stock.inStock) return "In stock";
  if (stock.outOfStock) return "Out of stock";
  return jsonAt(availabilityType, ["buyable"]) === true ? "In stock" : undefined;
}

// The fulfillment data nests stock per option, service and store; any `isInStock: true` means it can be
// bought somewhere, and only explicit out-of-stock flags without one mean it cannot.
function stockFlags(fulfillment: unknown): { inStock: boolean; outOfStock: boolean } {
  const flags = { inStock: false, outOfStock: false };
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (typeof value !== "object" || value === null) return;
    const fields = value as Record<string, unknown>;
    if (fields.isInStock === true) flags.inStock = true;
    if (fields.isOutOfStock === true || fields.isInStock === false) flags.outOfStock = true;
    Object.values(fields).forEach(visit);
  };
  visit(fulfillment);
  return flags;
}

function fieldWithArguments(item: unknown, prefix: string): unknown {
  if (typeof item !== "object" || item === null) return undefined;
  const key = Object.keys(item).find((candidate) => candidate === prefix.slice(0, -1) || candidate.startsWith(prefix));
  return key === undefined ? undefined : (item as Record<string, unknown>)[key];
}

// Apollo's normalised cache stores nested objects as `{ "__ref": "<key>" }`.
function resolve(state: unknown, value: unknown): unknown {
  const ref = jsonAt(value, ["__ref"]);
  return typeof ref === "string" ? jsonAt(state, [ref]) : value;
}
