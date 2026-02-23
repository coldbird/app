import { describe, it, expect } from "@jest/globals";

jest.mock("./godaddy.provider", () => ({
  godaddyProvider: { name: "godaddy-mock" },
}));

import { getRegistrarProvider } from "./index";

describe("getRegistrarProvider", () => {
  it("returns the GODADDY provider when type is GODADDY", () => {
    const provider = getRegistrarProvider("GODADDY");
    expect(provider).toEqual({ name: "godaddy-mock" });
  });

  it("returns an object for GODADDY (not undefined)", () => {
    const provider = getRegistrarProvider("GODADDY");
    expect(provider).toBeDefined();
  });

  it("throws for an unsupported provider type", () => {
    expect(() =>
      getRegistrarProvider("NAMECHEAP" as unknown as "GODADDY"),
    ).toThrow('Domain provider "NAMECHEAP" is not yet supported.');
  });

  it("throws with a descriptive message containing the provider name", () => {
    const unknownType = "ROUTE53" as unknown as "GODADDY";
    expect(() => getRegistrarProvider(unknownType)).toThrow(/ROUTE53/);
  });
});
