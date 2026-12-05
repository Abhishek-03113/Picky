import { looksLikeProductLink, supportedStoresText } from "@picky/catalog/sites";
import { ApiRequestError } from "../api/json-requester.ts";
import type { SignInMode } from "../auth/sign-in-search.ts";

const BAD_REQUEST = 400;
const UNAUTHORIZED = 401;
const NOT_FOUND = 404;
const CONFLICT = 409;

/**
 * What a shopper reads when a page fails to load. The thrown message names ids and HTTP statuses for
 * the logs; the screen only says what happened and what to try.
 *
 * @example routeErrorMessage(new ApiRequestError('No product with id "x"', 404)) // "This product or comparison…"
 */
export function routeErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError && error.status === NOT_FOUND) {
    return "This product or comparison isn't in your Picky account any more.";
  }
  return "Picky couldn't load this page. Check your connection, then try again.";
}

/**
 * What a shopper reads when saving a pasted link failed: a nudge toward a real product link when the
 * link is not one, else a retry hint. The extension's own reason is written for the logs.
 *
 * @example importErrorMessage("https://example.com") // "That link isn't a product. Paste…"
 */
export function importErrorMessage(pastedUrl: string): string {
  if (!looksLikeProductLink(pastedUrl.trim())) {
    return `That link isn't a product. Paste a link to one product on ${supportedStoresText("or")}.`;
  }
  return "Picky couldn't save that product. Reload this page, then try again.";
}

/** What the shopper was doing when a request failed, phrased to follow "Picky couldn't …". */
export type ShopperAction = "add it to your cart" | "make that cart" | "make that comparison";

/**
 * What a shopper reads when an action on their account failed. The API's reason (ids, paths, statuses)
 * stays in the console; the screen says what didn't happen and what to try.
 *
 * @example actionErrorMessage("make that cart") // "Picky couldn't make that cart. Check your connection, then try again."
 */
export function actionErrorMessage(action: ShopperAction): string {
  return `Picky couldn't ${action}. Check your connection, then try again.`;
}

/**
 * What a shopper reads when signing in or creating an account failed: the cases they can fix
 * (wrong password, taken email, too-short password) by name, anything else as a retry.
 *
 * @example signInErrorMessage(new ApiRequestError("Email or password is incorrect", 401), "signin") // "That email and password don't match…"
 */
export function signInErrorMessage(error: unknown, mode: SignInMode): string {
  const status = error instanceof ApiRequestError ? error.status : null;
  if (status === UNAUTHORIZED)
    return "That email and password don't match a Picky account. Check them, then try again.";
  if (status === CONFLICT) return "There's already a Picky account for that email. Sign in instead.";
  if (status === BAD_REQUEST && mode === "signup") {
    return "Use a valid email and a password of at least 8 characters, then try again.";
  }
  if (status === BAD_REQUEST) return "Check your email and password, then try again.";
  return "Picky couldn't reach your account. Check your connection, then try again.";
}

/**
 * Writes the developer reason for a failed request to the console, so support can see what the
 * shopper-facing message left out.
 *
 * @example new QueryCache({ onError: logApiError })
 */
export function logApiError(error: unknown): void {
  const status = error instanceof ApiRequestError ? error.status : null;
  const reason = error instanceof Error ? error.message : String(error);
  console.warn("picky.request_failed", { status, reason });
}
