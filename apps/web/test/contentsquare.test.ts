import { describe, expect, test } from "bun:test";
import { contentsquareTagId } from "../src/analytics/contentsquare.ts";

describe("contentsquareTagId", () => {
  test("returns the trimmed tag id", () => {
    expect(contentsquareTagId({ VITE_CONTENTSQUARE_TAG_ID: " 81c677ba742d7 " })).toBe("81c677ba742d7");
  });

  test("turns the tag off when the id is missing, blank, malformed or not a string", () => {
    const envs = [
      {},
      { VITE_CONTENTSQUARE_TAG_ID: "  " },
      { VITE_CONTENTSQUARE_TAG_ID: "../x" },
      { VITE_CONTENTSQUARE_TAG_ID: 1368936 },
    ];
    for (const env of envs) expect(contentsquareTagId(env)).toBeUndefined();
  });
});
