/** Contentsquare's tag host; the tag id picks the project. */
const TAG_HOST = "https://t.contentsquare.net/uxa/";

/** Tag ids are short alphanumeric strings; anything else is a typo and must not reach a script URL. */
const TAG_ID_PATTERN = /^[a-z0-9]+$/i;

/** Contentsquare's command queue: a plain array until the tag loads, then the tag's own object with `push`. */
interface UxaQueue {
  push(command: unknown[]): unknown;
}

/** The slice of `window` the Contentsquare tag needs. */
export interface ContentsquareWindow {
  document: Pick<Document, "createElement" | "head">;
  _uxa?: UxaQueue;
}

/**
 * Reads the Contentsquare tag URL from Vite's env; a missing, blank or malformed tag id turns the tag off.
 *
 * @example contentsquareTagUrl({ VITE_CONTENTSQUARE_TAG_ID: "a1b2c3" }) // "https://t.contentsquare.net/uxa/a1b2c3.js"
 */
export function contentsquareTagUrl(env: Readonly<Record<string, unknown>>): string | undefined {
  const raw = env["VITE_CONTENTSQUARE_TAG_ID"];
  const tagId = typeof raw === "string" ? raw.trim() : "";
  return TAG_ID_PATTERN.test(tagId) ? `${TAG_HOST}${tagId}.js` : undefined;
}

/**
 * Loads the Contentsquare tag and returns a callback that reports a client-side route change as a page view.
 * The tag records the first page view itself, so the callback is only for later navigations.
 *
 * @example const trackPageview = injectContentsquare(window, url); trackPageview("/library")
 */
export function injectContentsquare(target: ContentsquareWindow, tagUrl: string): (path: string) => void {
  target._uxa ??= [];
  const script = target.document.createElement("script");
  script.async = true;
  script.src = tagUrl;
  target.document.head.appendChild(script);
  return (path) => {
    // Read the queue each time: once loaded, the tag swaps the array for its own object.
    target._uxa ??= [];
    target._uxa.push(["trackPageview", path]);
  };
}
