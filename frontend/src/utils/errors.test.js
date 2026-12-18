import { describe, expect, test } from "vitest";
import { toErrorMessage } from "./errors";

describe("toErrorMessage", () => {
  test("extracts the message from a Vercel-style error object", () => {
    const error = {
      response: {
        data: {
          error: { code: "500", message: "A server error has occurred" },
        },
      },
    };

    expect(toErrorMessage(error, "fallback")).toBe(
      "A server error has occurred",
    );
  });

  test("returns a plain string API error unchanged", () => {
    expect(
      toErrorMessage({ response: { data: { error: "bad credentials" } } }),
    ).toBe("bad credentials");
  });

  test("handles a rejected payload object without an axios response", () => {
    expect(toErrorMessage({ code: "AUTH_FAILED", message: "Try again" })).toBe(
      "Try again",
    );
  });

  test("falls back when the error cannot be rendered", () => {
    expect(toErrorMessage({}, "Something went wrong")).toBe(
      "Something went wrong",
    );
  });
});
