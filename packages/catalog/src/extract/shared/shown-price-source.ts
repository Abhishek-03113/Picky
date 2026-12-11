import { parseMoney } from "../../money/parse-money.ts";
import { firstText } from "../../page/page-node.ts";
import { namedSource, type LayeredSource } from "./layered-reader.ts";

/**
 * The price a store's page shows, read from the first selector with text. `currency` is used for an
 * amount without a symbol or code; pass undefined for a store whose prices follow the visitor, so a price
 * is kept only when the page says its currency.
 *
 * @example shownPriceSource("dollargeneral-price", [".product-price"], "USD")(page, ref) // { price: { amount: 1.25, currency: "USD" } }
 */
export function shownPriceSource(
  name: string,
  selectors: readonly string[],
  currency: string | undefined,
): LayeredSource {
  return namedSource(name, (page) => {
    const text = firstText(page, selectors);
    const price = text === null ? null : parseMoney(text, currency);
    return price === null ? null : { price };
  });
}
