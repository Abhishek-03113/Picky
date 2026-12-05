# Adding a shopping site

Every storefront Picky reads is one entry in the site registry. The extension manifest, link checks,
right-click menu, store filter, homepage, UI copy and privacy policy all read the store list from it,
so a new store is mostly data plus a page reader.

**Another Amazon country** (amazon.co.uk, say) is one line: add `{ domain, currency, exampleAsin }` to
`AMAZON_STOREFRONTS` in `shopping-sites.ts`. It shares Amazon's name, reader and product paths, shows
as "Amazon" everywhere shoppers look, and keeps its own stored source id (`"amazon.co.uk"`), because
the same ASIN can be a different listing in another country. Then do steps 3 and 4.

## 1. Register the store

Add an entry to `SITE_LIST` in [`packages/catalog/src/sites/shopping-sites.ts`](../packages/catalog/src/sites/shopping-sites.ts)
(the fields are documented on `ShoppingSite` in `shopping-site.ts`):

| Field              | Example                                     | Used for                                                 |
| ------------------ | ------------------------------------------- | -------------------------------------------------------- |
| `source`           | `"croma.com"`                               | Stored with every snapshot. Never rename it later.       |
| `label`, `brand`   | `"Croma"`, `"Croma"`                        | Store name shoppers see (storefronts of one store share it); `brand` for "not affiliated with …" notices. |
| `reader`           | `"croma"`                                   | Which page reader in `site-extractors.ts` reads it.      |
| `host`             | `"www.croma.com"`                           | Host permission and URL matching (bare domain accepted). |
| `productPaths`     | `["/*/p/*"]`                                | Right-click menu and the Alt+click link check.           |
| `productPagesHint` | `"/p/… pages"`                              | The extension's "supported sites" list.                  |
| `exampleUrl`       | a real product URL                          | Error messages; the registry tests read it.              |
| `currency`         | `"INR"`                                     | Prices shown without a currency symbol.                  |
| `searchUrl`        | `"https://www.croma.com/search?q={query}"`  | Optional: adds a "Search Croma" row to comparisons.      |

Order matters only for display (store filter, lists).

**Beta stores.** A store whose reader was written without captured pages gets `status: "beta"`.
Store lists show it as Beta (a store is tagged only when every storefront is beta), and the fixture
test exempts it from needing a captured page (step 3). Drop the flag once a real page is captured as a
fixture and the reader passes it. Beta entries go after the established stores in `SITE_LIST`, so those
stay first in every list.

**Another Amazon country.** Add one line to `AMAZON_STOREFRONTS` with its domain, currency and
`beta: true`. Its brand row label goes in `BRAND_LABELS` in `amazon-extractor.ts` if the language is new.

## 2. Give it a page reader

TypeScript now fails in [`packages/catalog/src/extract/site-extractors.ts`](../packages/catalog/src/extract/site-extractors.ts)
until the new `reader` has a factory in `READERS`. Pick the cheapest one that works:

- **The page has schema.org `Product` JSON-LD** (most stores do; check for a
  `<script type="application/ld+json">` with `"@type": "Product"`): use
  `createJsonLdExtractor(site, rules)` from `extract/shared/json-ld-extractor.ts`. `rules` needs only
  `parseProductUrl`; add `readSpecGroups` / `readHighlights` when the spec table is in the page rather
  than the JSON-LD. `extract/flipkart/` is the worked example.
- **The page states the product in several places** (JSON-LD, page-state JSON, its own widgets, meta
  tags): use `createLayeredExtractor(site, rules)` from `extract/shared/layered-reader.ts`. `rules`
  gives `parseProductUrl` and `sources`, most trusted first; each field (title, price, list price,
  images, rating, …) comes from the first source that has it. Ready-made sources are `jsonLdSource`,
  `metaSource` and `microdataSource`; write the store's own with `namedSource("<store>-…", (page) => …)`,
  using `readEmbeddedJson` (`extract/shared/embedded-json.ts`) for `__NEXT_DATA__` style state and
  `jsonAt` / `jsonText` / `jsonNumber` (`extract/shared/json-path.ts`) to walk it with every step
  guarded. Add `readSpecGroups`, `readHighlights` and `readVariant` as the page allows.
  `extract/walmart/` and `extract/target/` are worked examples.
- **No JSON-LD**: write a reader over the page's own markup, as `extract/amazon/` does. Put it in
  `extract/<store>/`, keep it pure (it runs in the browser and on the server), and reuse
  `extract/shared/` for spec tables, breadcrumbs and money.

## 3. Test it

1. `bun run test`: the registry tests (`packages/catalog/test/shopping-sites.test.ts`) check that the
   reader owns `exampleUrl`, that the link check accepts it and that hosts don't clash.
2. Capture a real page as a golden fixture:
   ```sh
   bun run fixtures:capture "<product url>" <slug>
   ```
   The fixture test expects one per source. Until you have one, list the source in
   `SOURCES_WITHOUT_FIXTURES` in `packages/catalog/test/page-fixtures.test.ts`.
3. Load the unpacked extension (`bun run build:extension`), open a product page and check Quick Look,
   right-click → Save to Picky and Alt+click on a product link.

## 4. Release

- Hand-written store copy the build cannot fill: the Chrome Web Store listing in
  [`chrome-web-store.md`](chrome-web-store.md) and `apps/extension/store/promo.html` (re-render the
  promo PNGs). A test fails until the listing names the new domain and the promo tile names the store
  (the tile says "Amazon", not each Amazon country).
- Bump `version` in `apps/extension/public/manifest.json`. A new required host permission makes Chrome
  disable the extension for existing users until they accept it, so say why in the release notes. A site
  with `status: "beta"` avoids that: its host becomes an optional host permission, asked the first time
  Picky must download a page there ("Allow Picky on <Store>" toast), and its Alt+click and Save pill
  scripts are registered at runtime once allowed (`apps/extension/src/permissions/`).
- Update `LAST_UPDATED` on the privacy page: its store list changed.
