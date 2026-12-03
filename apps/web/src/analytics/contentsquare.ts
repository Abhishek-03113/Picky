/** Tag ids (Contentsquare's hashed project id) are lowercase hex, about 13 characters; anything else is a typo. */
const TAG_ID_PATTERN = /^[0-9a-f]+$/;

/**
 * Reads the Contentsquare tag id from Vite's env; a missing, blank or malformed id turns the tag off.
 *
 * @example contentsquareTagId({ VITE_CONTENTSQUARE_TAG_ID: " 81c677ba742d7 " }) // "81c677ba742d7"
 */
export function contentsquareTagId(env: Readonly<Record<string, unknown>>): string | undefined {
  const raw = env["VITE_CONTENTSQUARE_TAG_ID"];
  const tagId = typeof raw === "string" ? raw.trim() : "";
  return TAG_ID_PATTERN.test(tagId) ? tagId : undefined;
}
