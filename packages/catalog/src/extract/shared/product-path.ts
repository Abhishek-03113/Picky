import type { ShoppingSite } from "../../sites/shopping-site.ts";
import { siteHosts } from "../../sites/site-urls.ts";
import type { ProductUrlRef } from "./json-ld-extractor.ts";
import { parseUrlOnHosts } from "./parse-site-url.ts";

/**
 * Reads a product URL whose path alone identifies the product: `path` must match the whole pathname, with
 * the product id as its group named `id`. The canonical URL is the matched path on the store's host,
 * without the query or fragment (tracking). Null for another host or path.
 *
 * @example parseProductPath("https://www.lowes.com/pd/Drill/5013491?x=1", lowes, /^\/pd\/[^/]+\/(?<id>\d+)\/?$/)
 * // { productId: "5013491", canonicalUrl: "https://www.lowes.com/pd/Drill/5013491" }
 */
export function parseProductPath(pageUrl: string, site: ShoppingSite, path: RegExp): ProductUrlRef | null {
  const url = parseUrlOnHosts(pageUrl, new Set(siteHosts(site)));
  const match = url === null ? null : path.exec(url.pathname);
  const productId = match?.groups?.id;
  if (url === null || productId === undefined) return null;
  return { productId, canonicalUrl: `https://${site.host}${url.pathname.replace(/\/$/, "")}` };
}
