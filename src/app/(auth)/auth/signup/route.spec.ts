/** @jest-environment node */
import { describe, it, expect, afterEach } from "@jest/globals";
import { GET } from "./route";

const original = { ...process.env };

describe("GET /auth/signup", () => {
  afterEach(() => {
    process.env = { ...original };
  });

  it("should redirect to the Authentik enrollment flow", () => {
    process.env.AUTHENTIK_ISSUER = "https://auth.example.com/application/o/coldbirds/";

    const res = GET(new Request("https://app.example.com/auth/signup"));

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("https://auth.example.com/if/flow/");
  });

  it("should fall back to the login page when Authentik is not configured", () => {
    delete process.env.AUTHENTIK_ISSUER;

    const res = GET(new Request("https://app.example.com/auth/signup"));

    expect(res.headers.get("location")).toBe("https://app.example.com/auth/login");
  });
});
