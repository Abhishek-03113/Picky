import {
  filterSpecGroups,
  NO_DETAILS_LISTED,
  specCountLabel,
  type ProductSnapshot,
  type SpecGroup,
} from "@picky/catalog";
import type { ReadColorOption } from "../../link-capture/color-page-reader.ts";
import type { Dom } from "../dom.ts";
import { renderSpecColorOptionsView } from "./spec-color-options-view.ts";
import { renderSpecHighlightsView } from "./spec-highlights-view.ts";
import { renderGroupChips, renderGroupSections, renderNoMatches } from "./spec-groups-view.ts";
import { renderSpecPriceView } from "./spec-price-view.ts";
import { renderSpecSearchView } from "./spec-search-view.ts";
import { renderSpecSizeChartsView } from "./spec-size-charts-view.ts";
import { renderSpecSummaryView } from "./spec-summary-view.ts";

/**
 * The spec sheet content, host-agnostic: product summary, price, highlights, colours, size chart, then searchable spec
 * groups. It is a size container (see spec-sheet.css) so it lays out for the width it is given, not
 * the viewport: the popup stays compact and the Quick Look card gets the web's wide layout. It does
 * not scroll itself; the host's scroll container is what the sticky search + chips stick inside.
 * Typing only swaps the count, chips and group nodes, so the input keeps focus.
 *
 * @example overlayBody.append(renderSpecSheetContent(dom, snapshot))
 */
export function renderSpecSheetContent(
  dom: Dom,
  snapshot: ProductSnapshot,
  readColor: ReadColorOption | null = null,
): HTMLElement {
  const content = dom.el("div", { className: "spec-content" }, [
    renderSpecSummaryView(dom, snapshot),
    renderSpecPriceView(dom, snapshot),
    ...renderSpecHighlightsView(dom, snapshot.highlights),
    ...renderSpecColorOptionsView(dom, snapshot.colorOptions, readColor),
    ...renderSpecSizeChartsView(dom, snapshot.sizeCharts),
    renderSpecSheet(dom, snapshot.specGroups),
  ]);
  return dom.el("div", { className: "spec-view" }, [content]);
}

/**
 * The popup's spec view: the shared content inside a <main> that is the popup's scroll container.
 *
 * @example root.replaceChildren(renderShell(dom, { onBack, title: "Specifications" }, renderSpecSheetView(dom, snapshot)))
 */
export function renderSpecSheetView(
  dom: Dom,
  snapshot: ProductSnapshot,
  readColor: ReadColorOption | null = null,
): HTMLElement {
  return dom.el("main", { className: "body spec-body" }, [renderSpecSheetContent(dom, snapshot, readColor)]);
}

interface SheetSlots {
  count: HTMLElement;
  chips: HTMLElement;
  results: HTMLElement;
}

function renderSpecSheet(dom: Dom, groups: readonly SpecGroup[]): HTMLElement {
  const slots: SheetSlots = {
    count: dom.el("span", { className: "subtle" }),
    chips: dom.el("div", { className: "chips-slot" }),
    results: dom.el("div", { className: "groups-slot" }),
  };
  const repaint = (query: string): void => paintSheet(dom, groups, slots, query, clearSearch);
  const search = renderSpecSearchView(dom, repaint);
  const clearSearch = (): void => {
    search.input.value = "";
    repaint("");
    search.input.focus();
  };
  repaint("");
  return dom.el("section", { className: "spec-sheet", attrs: { "aria-labelledby": "spec-sheet-title" } }, [
    dom.el("div", { className: "spec-sheet-head" }, [
      dom.el("h2", { attrs: { id: "spec-sheet-title" }, text: "Details" }),
      slots.count,
    ]),
    dom.el("div", { className: "spec-sheet-tools" }, [search.element, slots.chips]),
    slots.results,
  ]);
}

/** Replaces only the count, chips and results; the search input is never touched. */
function paintSheet(
  dom: Dom,
  groups: readonly SpecGroup[],
  slots: SheetSlots,
  query: string,
  onClear: () => void,
): void {
  const visible = filterSpecGroups(groups, query);
  slots.count.textContent = specCountLabel(groups, visible, query);
  slots.chips.replaceChildren(...nodesOf(renderGroupChips(dom, visible)));
  slots.results.replaceChildren(...renderResults(dom, groups, visible, query, onClear));
}

function renderNoDetails(dom: Dom): HTMLElement {
  return dom.el("div", { className: "spec-card empty-state" }, [dom.el("strong", { text: NO_DETAILS_LISTED })]);
}

function nodesOf(node: HTMLElement | null): HTMLElement[] {
  return node === null ? [] : [node];
}

function renderResults(
  dom: Dom,
  groups: readonly SpecGroup[],
  visible: readonly SpecGroup[],
  query: string,
  onClear: () => void,
): HTMLElement[] {
  if (groups.length === 0) return [renderNoDetails(dom)];
  if (visible.length === 0) return [renderNoMatches(dom, query, onClear)];
  return [renderGroupSections(dom, visible)];
}
