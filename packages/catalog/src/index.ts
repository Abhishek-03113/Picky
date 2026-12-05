export * from "./product-snapshot.ts";
export * from "./sites/index.ts";
export type { CatalogComparisonDetail, CatalogComparisonSummary } from "./comparison-types.ts";
export type { CatalogUser } from "./user-types.ts";
export type {
  CartItem,
  CartItemInput,
  CatalogCartDetail,
  CatalogCartSummary,
  PriceHistory,
  PriceObservation,
  SharedCartItem,
  SharedCartView,
} from "./cart/cart-types.ts";
export { groupCartByStore, nameStorefrontsApart, type CartStoreGroup } from "./cart/group-cart-by-store.ts";
export { cartSavings, cartTotals, type CartSavings, type CartTotals } from "./cart/cart-totals.ts";
export { isUnavailable, lineTotal } from "./cart/cart-item-state.ts";
export { sumByCurrency } from "./cart/money-sums.ts";
export {
  buildCheckoutPlan,
  checkoutStepSummary,
  type CheckoutPlan,
  type CheckoutStep,
  type SkippedItem,
  type SkippedReason,
} from "./cart/checkout-plan.ts";
export {
  describePriceTrend,
  observationsSinceAdded,
  priceRange,
  sameCurrencyObservations,
  sparklinePoints,
  type PriceTrend,
} from "./present/price-trend.ts";
export {
  describeSupportedProductUrls,
  extractProductSnapshot,
  findSiteExtractor,
  isSupportedProductUrl,
} from "./extract/extract-product.ts";
export type { SiteExtractor } from "./extract/site-extractor.ts";
export { SITE_EXTRACTORS } from "./extract/site-extractors.ts";
export { ProductPageError } from "./extract/product-page-error.ts";
export type { PageNode } from "./page/page-node.ts";
export { parseMoney } from "./money/parse-money.ts";
export { buildComparisonMatrix } from "./compare/build-matrix.ts";
export { searchableSites, storeSearchUrl } from "./compare/store-search-url.ts";
export type {
  ComparisonCell,
  ComparisonGroup,
  ComparisonMatrix,
  ComparisonOptions,
  ComparisonRow,
} from "./compare/types.ts";
export { availabilityTone, type AvailabilityTone } from "./present/availability-tone.ts";
export { discountPercent, formatMoney, listPriceLabel, savingsAmount } from "./present/money-format.ts";
export { pluralize } from "./present/pluralize.ts";
export {
  countSpecs,
  filterSpecGroups,
  NO_DETAILS_LISTED,
  specCountLabel,
  specGroupAnchor,
} from "./present/spec-search.ts";
export { formatCaptureTime } from "./present/capture-time.ts";
export { sourceLabel } from "./present/source-label.ts";
export { ratingCountLabel } from "./present/rating-label.ts";
export {
  COMPARE_SHORTCUT,
  QUICK_LOOK_SHORTCUT,
  altClickText,
  detectOperatingSystem,
  shortcutKeyLabels,
  shortcutText,
  type NavigatorLike,
  type OperatingSystem,
  type ShortcutKeys,
} from "./present/os-shortcuts.ts";
export {
  LENGTH_UNITS,
  convertLength,
  measurementColumn,
  sizeChartInUnit,
  sizeChartUnit,
  type LengthUnit,
} from "./present/size-chart-units.ts";
