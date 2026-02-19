/**
 * Jest global setup — runs before every test file.
 *
 * Registers @testing-library/jest-dom matchers and sets up
 * commonly mocked modules so individual test files don't have to.
 */

import "@testing-library/jest-dom";

/* ── Global module mocks ──────────────────────────────────────────────────── */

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
