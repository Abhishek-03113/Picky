import { describe, expect, test } from "bun:test";
import { type ContentsquareWindow, contentsquareTagUrl, injectContentsquare } from "../src/analytics/contentsquare.ts";

describe("contentsquareTagUrl", () => {
  test("builds the tag URL from a trimmed tag id", () => {
    expect(contentsquareTagUrl({ VITE_CONTENTSQUARE_TAG_ID: " a1b2c3 " })).toBe(
      "https://t.contentsquare.net/uxa/a1b2c3.js",
    );
  });

  test("turns the tag off when the id is missing, blank, malformed or not a string", () => {
    for (const env of [
      {},
      { VITE_CONTENTSQUARE_TAG_ID: "  " },
      { VITE_CONTENTSQUARE_TAG_ID: "../x" },
      { VITE_CONTENTSQUARE_TAG_ID: 3 },
    ]) {
      expect(contentsquareTagUrl(env)).toBeUndefined();
    }
  });
});

describe("injectContentsquare", () => {
  function fakeWindow(): { target: ContentsquareWindow; appended: { async: boolean; src: string }[] } {
    const appended: { async: boolean; src: string }[] = [];
    const head = { appendChild: (node: { async: boolean; src: string }) => appended.push(node) };
    const document = { createElement: () => ({ async: false, src: "" }), head };
    return { target: { document: document as unknown as ContentsquareWindow["document"] }, appended };
  }

  test("appends one async script for the tag", () => {
    const { target, appended } = fakeWindow();
    injectContentsquare(target, "https://t.contentsquare.net/uxa/a1.js");
    expect(appended).toEqual([{ async: true, src: "https://t.contentsquare.net/uxa/a1.js" }]);
  });

  test("queues page views, and keeps reporting after the tag replaces its queue", () => {
    const { target } = fakeWindow();
    const trackPageview = injectContentsquare(target, "https://t.contentsquare.net/uxa/a1.js");
    trackPageview("/library");
    expect(target._uxa).toEqual([["trackPageview", "/library"]]);

    const loadedTag: unknown[][] = [];
    target._uxa = { push: (command) => loadedTag.push(command) };
    trackPageview("/privacy");
    expect(loadedTag).toEqual([["trackPageview", "/privacy"]]);
  });
});
