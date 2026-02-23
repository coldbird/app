import { describe, it, expect, jest } from "@jest/globals";

jest.mock("./instantly.provider", () => ({
  instantlyProvider: { trackingSubdomain: "test" },
}));

import { getProvider } from "./index";

describe("getProvider", () => {
  it("returns instantlyProvider for INSTANTLY", () => {
    const provider = getProvider("INSTANTLY");

    expect(provider).toEqual({ trackingSubdomain: "test" });
  });

  it("throws not-yet-supported for SMARTLEAD", () => {
    expect(() => getProvider("SMARTLEAD")).toThrow(
      'Provider "SMARTLEAD" is not yet supported.',
    );
  });

  it("throws not-yet-supported for PLUSVIBE", () => {
    expect(() => getProvider("PLUSVIBE")).toThrow(
      'Provider "PLUSVIBE" is not yet supported.',
    );
  });

  it("throws not-yet-supported for EMAIL_BISON", () => {
    expect(() => getProvider("EMAIL_BISON")).toThrow(
      'Provider "EMAIL_BISON" is not yet supported.',
    );
  });

  it("throws for unknown sequencer type", () => {
    expect(() => getProvider("NONEXISTENT")).toThrow(
      "Unknown sequencer type: NONEXISTENT",
    );
  });

  it("throws for empty string", () => {
    expect(() => getProvider("")).toThrow("Unknown sequencer type: ");
  });
});
