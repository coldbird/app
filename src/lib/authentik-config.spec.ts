import { describe, it, expect } from "@jest/globals";
import {
  readAuthentikConfig,
  buildEndSessionUrl,
  buildAccountUrl,
  buildSignupUrl,
  safeCallbackPath,
} from "./authentik-config";

const ENV = {
  AUTHENTIK_ISSUER: "https://auth.example.com/application/o/sequence/",
  AUTHENTIK_CLIENT_ID: "sequence",
  AUTHENTIK_CLIENT_SECRET: "shh",
};

describe("authentik-config", () => {
  describe("readAuthentikConfig", () => {
    it("should return the config with the issuer unchanged", () => {
      expect(readAuthentikConfig(ENV)).toEqual({
        issuer: "https://auth.example.com/application/o/sequence/",
        clientId: "sequence",
        clientSecret: "shh",
      });
    });

    it("should throw naming the missing variable", () => {
      expect(() => readAuthentikConfig({ ...ENV, AUTHENTIK_CLIENT_SECRET: "" })).toThrow(
        /AUTHENTIK_CLIENT_SECRET/,
      );
    });
  });

  describe("buildEndSessionUrl", () => {
    it("should point at the provider end-session endpoint", () => {
      expect(buildEndSessionUrl(ENV)).toBe("https://auth.example.com/application/o/sequence/end-session/");
    });

    it("should return null when Authentik is not configured", () => {
      expect(buildEndSessionUrl({})).toBeNull();
    });
  });

  describe("buildAccountUrl", () => {
    it("should point at the Authentik user settings page", () => {
      expect(buildAccountUrl(ENV)).toBe("https://auth.example.com/if/user/");
    });

    it("should return null when Authentik is not configured", () => {
      expect(buildAccountUrl({})).toBeNull();
    });
  });

  describe("buildSignupUrl", () => {
    it("should point at the default enrollment flow and return to the app login", () => {
      expect(buildSignupUrl({ ...ENV, NEXT_PUBLIC_APP_URL: "https://app.example.com" })).toBe(
        "https://auth.example.com/if/flow/automatedlinkedin-enrollment/?next=https%3A%2F%2Fapp.example.com%2Fauth%2Flogin",
      );
    });

    it("should use the configured enrollment flow slug", () => {
      expect(buildSignupUrl({ ...ENV, AUTHENTIK_ENROLLMENT_FLOW: "sequence-enrollment" })).toBe(
        "https://auth.example.com/if/flow/sequence-enrollment/",
      );
    });

    it("should omit next when the app URL is unknown", () => {
      expect(buildSignupUrl(ENV)).not.toContain("next=");
    });

    it("should return null when Authentik is not configured", () => {
      expect(buildSignupUrl({})).toBeNull();
    });
  });

  describe("safeCallbackPath", () => {
    it("should keep same-origin paths", () => {
      expect(safeCallbackPath("/campaigns?x=1")).toBe("/campaigns?x=1");
    });

    it.each(["https://evil.com", "//evil.com", "/\\evil.com", "", null, undefined])(
      "should fall back to /dashboard for %p",
      (value) => {
        expect(safeCallbackPath(value as string | null | undefined)).toBe("/dashboard");
      },
    );

    it("should not send users back to the legacy /login path", () => {
      expect(safeCallbackPath("/login")).toBe("/dashboard");
    });

    it("should not send users back to the login page", () => {
      expect(safeCallbackPath("/auth/login?callbackUrl=/x")).toBe("/dashboard");
    });
  });
});
