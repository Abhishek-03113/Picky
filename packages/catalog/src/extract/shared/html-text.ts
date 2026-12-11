const TAG = /<[^>]+>/g;
const WHITESPACE_RUN = /\s+/g;
const HTML_ENTITY = /&(?:amp|lt|gt|quot|#39|nbsp);/g;
const HTML_ENTITIES: Readonly<Record<string, string>> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
};

/**
 * The text of an HTML snippet that page state carries as a string: tags dropped, common entities decoded,
 * whitespace collapsed.
 *
 * @example htmlToText("<b>Weight:</b>&nbsp;1 lb") // "Weight: 1 lb"
 */
export function htmlToText(html: string): string {
  return html
    .replace(TAG, " ")
    .replace(HTML_ENTITY, (entity) => HTML_ENTITIES[entity] ?? entity)
    .replace(WHITESPACE_RUN, " ")
    .trim();
}
