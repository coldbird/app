import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";

import { signInWithAuthentikAction, signOutAction } from "./auth.actions";
import { signIn, signOut } from "@/lib/auth";

const mockedSignIn = signIn as jest.MockedFunction<typeof signIn>;
const mockedSignOut = signOut as jest.MockedFunction<typeof signOut>;

function form(entries: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) fd.set(k, v);
  return fd;
}

describe("auth.actions", () => {
  const originalIssuer = process.env.AUTHENTIK_ISSUER;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    if (originalIssuer === undefined) delete process.env.AUTHENTIK_ISSUER;
    else process.env.AUTHENTIK_ISSUER = originalIssuer;
  });

  describe("signInWithAuthentikAction", () => {
    it("should start the authentik flow and return to the requested path", async () => {
      await signInWithAuthentikAction(form({ callbackUrl: "/dashboard/domains" }));

      expect(mockedSignIn).toHaveBeenCalledWith("authentik", { redirectTo: "/dashboard/domains" });
    });

    it("should fall back to the dashboard for an off-site callback", async () => {
      await signInWithAuthentikAction(form({ callbackUrl: "https://evil.example" }));

      expect(mockedSignIn).toHaveBeenCalledWith("authentik", { redirectTo: "/dashboard" });
    });

    it("should fall back to the dashboard when no callback is given", async () => {
      await signInWithAuthentikAction(form({}));

      expect(mockedSignIn).toHaveBeenCalledWith("authentik", { redirectTo: "/dashboard" });
    });
  });

  describe("signOutAction", () => {
    it("should clear the session and return the Authentik end-session URL", async () => {
      process.env.AUTHENTIK_ISSUER = "https://auth.example.com/application/o/coldbirds/";

      const next = await signOutAction();

      expect(mockedSignOut).toHaveBeenCalledWith({ redirect: false });
      expect(next).toBe("https://auth.example.com/application/o/coldbirds/end-session/");
    });

    it("should return the login path when Authentik is not configured", async () => {
      delete process.env.AUTHENTIK_ISSUER;

      expect(await signOutAction()).toBe("/auth/login");
    });
  });
});
