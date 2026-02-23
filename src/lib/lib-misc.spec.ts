/**
 * Lib Misc Tests — Coverage for miscellaneous lib files at 0%
 *
 * Tests for:
 * - src/proxy.ts (middleware config)
 * - src/instrumentation-client.ts (Sentry init)
 * - src/lib/auth.ts (NextAuth setup)
 * - src/lib/auth.config.ts (edge-compatible auth config)
 * - src/lib/download-file.ts (client-side file download)
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// ═════════════════════════════════════════════════════════════════════════════
// src/lib/auth.config.ts — Edge-compatible auth config
// ═════════════════════════════════════════════════════════════════════════════

describe("authConfig", () => {
  it("should export a valid NextAuth config object", () => {
    const { authConfig } = require("@/lib/auth.config");
    expect(authConfig).toBeDefined();
    expect(authConfig.session).toEqual({ strategy: "jwt" });
    expect(authConfig.pages).toEqual({
      signIn: "/auth/login",
      error: "/auth/login",
    });
    expect(authConfig.providers).toEqual([]);
  });

  it("should have jwt callback that adds user id to token", async () => {
    const { authConfig } = require("@/lib/auth.config");
    const jwt = authConfig.callbacks.jwt;

    // When user object is present (sign in)
    const token1 = await jwt({
      token: { sub: "abc" },
      user: { id: "user_1", name: "Test" },
    });
    expect(token1.id).toBe("user_1");

    // When no user (subsequent requests)
    const token2 = await jwt({ token: { sub: "abc", id: "user_1" } });
    expect(token2.id).toBe("user_1");
  });

  it("should have session callback that injects user id", async () => {
    const { authConfig } = require("@/lib/auth.config");
    const session = authConfig.callbacks.session;

    const result = await session({
      session: { user: { id: "", name: "Test", email: "test@test.com" } },
      token: { id: "user_1" },
    });
    expect(result.user.id).toBe("user_1");
  });

  it("should have authorized callback that returns true", () => {
    const { authConfig } = require("@/lib/auth.config");
    const authorized = authConfig.callbacks.authorized;
    expect(authorized()).toBe(true);
    expect(authorized({})).toBe(true);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// src/lib/auth.ts — NextAuth setup with Credentials provider
// ═════════════════════════════════════════════════════════════════════════════

describe("auth module", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should export auth, signIn, signOut, handlers", () => {
    // Mock the heavy dependencies before requiring
    jest.mock("@/lib/db", () => ({ prisma: {} }));
    jest.mock("@/services/auth.service", () => ({
      validateCredentials: jest.fn<any>(),
    }));
    jest.mock("@/lib/validators/auth", () => ({
      loginSchema: {
        safeParse: jest.fn<any>().mockReturnValue({ success: false }),
      },
    }));

    const mod = require("@/lib/auth");
    expect(mod.auth).toBeDefined();
    expect(mod.signIn).toBeDefined();
    expect(mod.signOut).toBeDefined();
    expect(mod.handlers).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// src/instrumentation-client.ts — Sentry client instrumentation
// ═════════════════════════════════════════════════════════════════════════════

describe("instrumentation-client", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should initialize Sentry with correct config", () => {
    jest.mock("@sentry/nextjs", () => ({
      init: jest.fn<any>(),
      replayIntegration: jest.fn<any>().mockReturnValue({}),
      captureRouterTransitionStart: jest.fn<any>(),
    }));

    const sentry = require("@sentry/nextjs");
    // Re-require to trigger the module execution again
    jest.isolateModules(() => {
      require("@/instrumentation-client");
    });

    expect(sentry.init).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn: expect.stringContaining("sentry.io"),
        tracesSampleRate: 1,
        enableLogs: true,
        replaysSessionSampleRate: 0.1,
        replaysOnErrorSampleRate: 1.0,
        sendDefaultPii: true,
      }),
    );
  });

  it("should export onRouterTransitionStart", () => {
    const mod = require("@/instrumentation-client");
    expect(mod.onRouterTransitionStart).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// src/proxy.ts — Middleware (auth proxy)
// ═════════════════════════════════════════════════════════════════════════════

describe("proxy module", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should export a default middleware function", () => {
    // Mock next-auth: NextAuth(config) must return { auth: fn }
    jest.mock("next-auth", () => {
      const authFn = jest.fn<any>().mockReturnValue(jest.fn<any>());
      const NextAuth = jest.fn<any>().mockReturnValue({ auth: authFn });
      return { __esModule: true, default: NextAuth };
    });
    jest.mock("@/lib/auth.config", () => ({
      authConfig: {
        session: { strategy: "jwt" },
        pages: { signIn: "/auth/login", error: "/auth/login" },
        providers: [],
        callbacks: {
          jwt: jest.fn<any>(),
          session: jest.fn<any>(),
          authorized: jest.fn<any>().mockReturnValue(true),
        },
      },
    }));
    jest.mock("@/lib/constants", () => ({
      PUBLIC_ROUTES: ["/auth/login", "/auth/signup"],
      AUTH_ROUTES: { LOGIN: "/auth/login", SIGNUP: "/auth/signup" },
      DEFAULT_LOGIN_REDIRECT: "/dashboard",
    }));
    jest.mock("next/server", () => ({
      NextResponse: {
        next: jest.fn<any>().mockReturnValue({ status: 200 }),
        redirect: jest.fn<any>().mockReturnValue({ status: 302 }),
      },
    }));

    const mod = require("@/proxy");
    expect(mod.default).toBeDefined();
  });

  it("should export a config with matcher", () => {
    const mod = require("@/proxy");
    expect(mod.config).toBeDefined();
    expect(mod.config.matcher).toBeDefined();
    expect(Array.isArray(mod.config.matcher)).toBe(true);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// src/lib/download-file.ts — Client-side file download utility
// ═════════════════════════════════════════════════════════════════════════════

describe("downloadFileATag", () => {
  let downloadFileATag: (filePath: string, name?: string) => Promise<void>;
  let mockLink: { href: string; download: string; style: { display: string }; click: jest.Mock<any> };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();

    mockLink = {
      href: "",
      download: "",
      style: { display: "" },
      click: jest.fn<any>(),
    };

    // Use spyOn so we work with jsdom's real document
    jest.spyOn(document, "createElement").mockReturnValue(mockLink as unknown as HTMLElement);
    jest.spyOn(document.body, "appendChild").mockImplementation(jest.fn<any>());
    jest.spyOn(document.body, "removeChild").mockImplementation(jest.fn<any>());

    global.URL.createObjectURL = jest.fn<any>().mockReturnValue("blob:http://localhost/abc");
    global.URL.revokeObjectURL = jest.fn<any>();

    jest.spyOn(window, "open").mockImplementation(jest.fn<any>());

    const mod = require("@/lib/download-file");
    downloadFileATag = mod.downloadFileATag;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should download a file using an anchor tag", async () => {
    global.fetch = jest.fn<any>().mockResolvedValue({
      blob: jest.fn<any>().mockResolvedValue(new Blob(["content"])),
    });

    await downloadFileATag("/path/to/file.csv");

    expect(global.fetch).toHaveBeenCalledWith("/path/to/file.csv");
    expect(document.createElement).toHaveBeenCalledWith("a");
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });

  it("should use custom file name when provided", async () => {
    global.fetch = jest.fn<any>().mockResolvedValue({
      blob: jest.fn<any>().mockResolvedValue(new Blob(["content"])),
    });

    await downloadFileATag("/path/to/file.csv", "custom-name.csv");

    expect(mockLink.download).toBe("custom-name.csv");
  });

  it("should extract file name from path when no custom name", async () => {
    global.fetch = jest.fn<any>().mockResolvedValue({
      blob: jest.fn<any>().mockResolvedValue(new Blob(["content"])),
    });

    await downloadFileATag("/path/to/report.pdf");

    expect(mockLink.download).toBe("report.pdf");
  });

  it("should fall back to window.open when fetch fails", async () => {
    global.fetch = jest.fn<any>().mockRejectedValue(new Error("Network error"));

    await downloadFileATag("/path/to/file.csv");

    expect(window.open).toHaveBeenCalledWith("/path/to/file.csv", "_blank");
  });
});
