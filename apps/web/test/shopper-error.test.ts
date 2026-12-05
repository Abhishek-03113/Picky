import { supportedStoresText } from "@picky/catalog/sites";
import { describe, expect, test } from "bun:test";
import { ApiRequestError } from "../src/api/json-requester.ts";
import {
  actionErrorMessage,
  importErrorMessage,
  routeErrorMessage,
  signInErrorMessage,
} from "../src/format/shopper-error.ts";

describe("routeErrorMessage", () => {
  test("a 404 says the item is gone, without the id or status", () => {
    const message = routeErrorMessage(new ApiRequestError('No product with id "p9"', 404));
    expect(message).toBe("This product or comparison isn't in your Picky account any more.");
  });

  test("anything else asks for a retry, without the request path or status", () => {
    const message = routeErrorMessage(new ApiRequestError("Request to /api/products failed with HTTP 500", 500));
    expect(message).toBe("Picky couldn't load this page. Check your connection, then try again.");
    expect(routeErrorMessage(new Error("network down"))).toBe(message);
  });
});

describe("importErrorMessage", () => {
  test("a link that is not a product page names the stores to paste from", () => {
    expect(importErrorMessage("https://example.com/")).toBe(
      `That link isn't a product. Paste a link to one product on ${supportedStoresText("or")}.`,
    );
  });

  test("a real product link that failed asks for a retry", () => {
    expect(importErrorMessage(" https://www.amazon.in/dp/B09XS7JWHH ")).toBe(
      "Picky couldn't save that product. Reload this page, then try again.",
    );
  });
});

describe("actionErrorMessage", () => {
  test("names what didn't happen and asks for a retry", () => {
    expect(actionErrorMessage("add it to your cart")).toBe(
      "Picky couldn't add it to your cart. Check your connection, then try again.",
    );
  });
});

describe("signInErrorMessage", () => {
  test("a wrong password says the pair doesn't match, without the API's wording", () => {
    const message = signInErrorMessage(new ApiRequestError("Email or password is incorrect", 401), "signin");
    expect(message).toBe("That email and password don't match a Picky account. Check them, then try again.");
  });

  test("a taken email points to sign in, without echoing the address", () => {
    const message = signInErrorMessage(new ApiRequestError("An account for a@b.co already exists", 409), "signup");
    expect(message).toBe("There's already a Picky account for that email. Sign in instead.");
    expect(message).not.toContain("a@b.co");
  });

  test("a rejected sign-up body names the password rule, not the field schema", () => {
    const error = new ApiRequestError("Account body has invalid password; expected an 8+ character string", 400);
    expect(signInErrorMessage(error, "signup")).toBe(
      "Use a valid email and a password of at least 8 characters, then try again.",
    );
    expect(signInErrorMessage(error, "signin")).toBe("Check your email and password, then try again.");
  });

  test("a server or network failure asks for a retry, without the status", () => {
    const expected = "Picky couldn't reach your account. Check your connection, then try again.";
    expect(
      signInErrorMessage(new ApiRequestError("Request to /api/auth/login failed with HTTP 502", 502), "signin"),
    ).toBe(expected);
    expect(signInErrorMessage(new TypeError("Failed to fetch"), "signin")).toBe(expected);
  });
});
