import { readEmbeddedJson } from "../shared/embedded-json.ts";
import { jsonAt, jsonList, jsonNumber, jsonText } from "../shared/json-path.ts";
import { namedSource, type LayeredFields, type LayeredSource } from "../shared/layered-reader.ts";

// `window['__PRELOADED_STATE__'] = {...}` in an inline script; the global is gone once the page has loaded,
// so the state is read from the script text.
const PRELOADED_STATE_MARKER = "window['__PRELOADED_STATE__']";
const GTIN_DIGITS = /^\d{8,14}$/;

/**
 * List price, availability, barcode and model from Lowe's page state (`productDetails.<item id>`), for
 * what the JSON-LD leaves out. Null when the page has no state for the item the URL names.
 *
 * @example lowesStateSource("USD")(page, ref) // { listPrice: { amount: 179, currency: "USD" }, availability: "Available", gtin: "885911904919", model: "DCD793D1" }
 */
export function lowesStateSource(currency: string): LayeredSource {
  return namedSource("lowes-state", (page, ref) => {
    const details = jsonAt(readEmbeddedJson(page, { marker: PRELOADED_STATE_MARKER }), [
      "productDetails",
      ref.productId,
    ]);
    return details === undefined ? null : lowesFields(details, currency);
  });
}

function lowesFields(details: unknown, currency: string): Partial<LayeredFields> {
  const barcode = jsonText(jsonAt(details, ["product", "barcode"]));
  return {
    listPrice: wasPrice(details, currency),
    availability: jsonText(jsonAt(details, ["itemInventory", "analyticsData", "parcel", "availabilityStatus"])),
    gtin: barcode !== undefined && GTIN_DIGITS.test(barcode) ? barcode : undefined,
    model: jsonText(jsonAt(details, ["product", "modelId"])),
  };
}

// The "was" price counts only when it is above what the shopper pays now.
function wasPrice(details: unknown, currency: string): LayeredFields["listPrice"] | undefined {
  const was = jsonNumber(jsonAt(details, ["mfePrice", "price", "additionalData", "wasPrice"]));
  const final = jsonNumber(
    jsonAt(jsonList(jsonAt(details, ["location", "price", "pricingDataList"]))[0], ["finalPrice"]),
  );
  if (was === undefined || final === undefined || was <= final) return undefined;
  return { amount: was, currency };
}
