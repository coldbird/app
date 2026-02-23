/**
 * Jest global setup — runs before every test file.
 *
 * Registers @testing-library/jest-dom matchers and sets up
 * commonly mocked modules so individual test files don't have to.
 */

import "@testing-library/jest-dom";
import { TextEncoder, TextDecoder } from "node:util";

/* ── Polyfills for jsdom ─────────────────────────────────────────────────── */
Object.assign(globalThis, { TextEncoder, TextDecoder });

/* ── Global module mocks ──────────────────────────────────────────────────── */

/**
 * Mock @/prisma/client — uses import.meta.url which is unavailable in Jest's
 * CJS-based runtime. Provide a stub PrismaClient.
 */
jest.mock("@/prisma/client", () => ({
  PrismaClient: jest.fn(),
  Prisma: { sql: jest.fn(), join: jest.fn(), raw: jest.fn() },
}));

/**
 * Mock @/lib/db — default prisma instance.
 * Individual tests override specific model methods via jest.mock factory.
 */
jest.mock("@/lib/db", () => {
  const modelProxy = () =>
    new Proxy(
      {},
      {
        get(_t, method) {
          if (typeof method === "string") return jest.fn();
          return undefined;
        },
      },
    );

  return {
    prisma: new Proxy(
      {
        // Top-level Prisma methods
        $queryRaw: jest.fn(),
        $queryRawUnsafe: jest.fn(),
        $executeRaw: jest.fn(),
        $executeRawUnsafe: jest.fn(),
        $transaction: jest.fn((fn: unknown) =>
          typeof fn === "function" ? fn({}) : Promise.resolve([]),
        ),
      } as Record<string, unknown>,
      {
        get(target, prop) {
          if (typeof prop === "string" && prop in target) {
            return target[prop];
          }
          // Return a proxy for any model name that stubs all Prisma methods
          if (typeof prop === "string") {
            return modelProxy();
          }
          return undefined;
        },
      },
    ),
  };
});

/**
 * Mock @/lib/auth — NextAuth uses ESM-only imports (next-auth, @auth/core)
 * that cannot be loaded in Jest's CJS environment.
 */
jest.mock("@/lib/auth", () => ({
  auth: jest.fn(() => Promise.resolve(null)),
  signIn: jest.fn(),
  signOut: jest.fn(),
  handlers: { GET: jest.fn(), POST: jest.fn() },
}));

/**
 * Mock next/cache — revalidatePath / revalidateTag are server-only
 * and cannot run in a jsdom test environment.
 */
jest.mock("next/cache", () => ({
  revalidatePath: jest.fn(),
  revalidateTag: jest.fn(),
  unstable_cache: jest.fn((fn: unknown) => fn),
}));

/**
 * Mock next/navigation — useRouter, redirect, usePathname, useSearchParams
 * are unavailable outside a Next.js runtime.
 */
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
    refresh: jest.fn(),
    back: jest.fn(),
    prefetch: jest.fn(),
  })),
  usePathname: jest.fn(() => "/"),
  useSearchParams: jest.fn(() => new URLSearchParams()),
  redirect: jest.fn(),
  notFound: jest.fn(),
}));

/**
 * Mock next/headers — cookies() and headers() are request-scoped
 * and unavailable in test environments.
 */
jest.mock("next/headers", () => ({
  cookies: jest.fn(() => ({
    get: jest.fn(),
    set: jest.fn(),
    delete: jest.fn(),
  })),
  headers: jest.fn(() => new Map()),
}));

/**
 * Mock imapflow — native TCP module that cannot run in jsdom.
 */
jest.mock("imapflow", () => ({
  ImapFlow: jest.fn().mockImplementation(() => ({
    connect: jest.fn().mockResolvedValue(undefined),
    logout: jest.fn().mockResolvedValue(undefined),
    close: jest.fn(),
    on: jest.fn(),
    getMailboxLock: jest.fn().mockResolvedValue({ release: jest.fn() }),
    status: jest.fn().mockResolvedValue({ messages: 0, unseen: 0 }),
    fetch: jest.fn().mockReturnValue({ [Symbol.asyncIterator]: () => ({ next: () => Promise.resolve({ done: true, value: undefined }) }) }),
    search: jest.fn().mockResolvedValue([]),
    messageFlagsAdd: jest.fn().mockResolvedValue(true),
    messageFlagsRemove: jest.fn().mockResolvedValue(true),
    messageDelete: jest.fn().mockResolvedValue(true),
    download: jest.fn().mockResolvedValue({ content: Buffer.from("") }),
    append: jest.fn().mockResolvedValue(undefined),
    noop: jest.fn().mockResolvedValue(undefined),
  })),
}));

/**
 * Mock cloudflare — SDK requires Web Fetch API not available in jsdom.
 */
jest.mock("cloudflare", () => {
  return {
    __esModule: true,
    default: jest.fn().mockImplementation(() => ({
      dns: { records: { list: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() } },
      zones: { get: jest.fn(), list: jest.fn(), settings: { get: jest.fn(), edit: jest.fn() } },
    })),
  };
});

/**
 * Mock nodemailer — SMTP transport cannot run in test env.
 */
jest.mock("nodemailer", () => ({
  createTransport: jest.fn().mockReturnValue({
    sendMail: jest.fn().mockResolvedValue({ messageId: "test-id" }),
    verify: jest.fn().mockResolvedValue(true),
    close: jest.fn(),
  }),
}));

/**
 * Mock resend — external API dependency.
 */
jest.mock("resend", () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: { send: jest.fn().mockResolvedValue({ id: "test-email-id" }) },
  })),
}));
