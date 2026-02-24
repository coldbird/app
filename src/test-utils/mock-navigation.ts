/**
 * Centralized helpers for customizing next/navigation mocks in tests.
 *
 * The global jest.setup.ts already mocks next/navigation with default values.
 * Use these helpers to customize router, pathname, and searchParams per-test.
 *
 * Usage:
 *   import { mockRouter, mockPathname, mockSearchParams, resetNavigationMocks } from "@/test-utils/mock-navigation";
 *
 *   beforeEach(() => {
 *     mockPathname("/dashboard/mailboxes");
 *     mockSearchParams({ page: "2", status: "ACTIVE" });
 *   });
 *
 *   afterEach(() => {
 *     resetNavigationMocks();
 *   });
 */

/* eslint-disable @typescript-eslint/no-require-imports */

interface MockRouterOverrides {
  readonly push?: jest.Mock;
  readonly replace?: jest.Mock;
  readonly refresh?: jest.Mock;
  readonly back?: jest.Mock;
  readonly prefetch?: jest.Mock;
}

interface NavigationModule {
  readonly useRouter: jest.Mock;
  readonly usePathname: jest.Mock;
  readonly useSearchParams: jest.Mock;
  readonly redirect: jest.Mock;
  readonly notFound: jest.Mock;
}

function getNavigationModule(): NavigationModule {
  return require("next/navigation") as NavigationModule;
}

/**
 * Override the mocked useRouter return value for the current test.
 */
export function mockRouter(overrides: MockRouterOverrides = {}): jest.Mock {
  const nav = getNavigationModule();
  const push = overrides.push ?? jest.fn<void, [url: string]>();
  const replace = overrides.replace ?? jest.fn<void, [url: string]>();
  const refresh = overrides.refresh ?? jest.fn<void, []>();
  const back = overrides.back ?? jest.fn<void, []>();
  const prefetch = overrides.prefetch ?? jest.fn<void, [url: string]>();

  nav.useRouter.mockReturnValue({ push, replace, refresh, back, prefetch });
  return push; // Convenience: most tests only assert push
}

/**
 * Override the mocked usePathname return value for the current test.
 */
export function mockPathname(pathname: string): void {
  const nav = getNavigationModule();
  nav.usePathname.mockReturnValue(pathname);
}

/**
 * Override the mocked useSearchParams return value for the current test.
 * Accepts a plain object of key-value pairs.
 */
export function mockSearchParams(params: Record<string, string> = {}): URLSearchParams {
  const nav = getNavigationModule();
  const searchParams = new URLSearchParams(params);
  nav.useSearchParams.mockReturnValue(searchParams);
  return searchParams;
}

/**
 * Override the mocked redirect function.
 */
export function mockRedirect(): jest.Mock {
  const nav = getNavigationModule();
  const redirect = jest.fn<never, [url: string]>();
  (nav as unknown as Record<string, jest.Mock>).redirect = redirect;
  return redirect;
}

/**
 * Reset all navigation mocks to their defaults.
 * Call in afterEach if you customized navigation in a test.
 */
export function resetNavigationMocks(): void {
  const nav = getNavigationModule();
  nav.useRouter.mockReturnValue({
    push: jest.fn<void, [url: string]>(),
    replace: jest.fn<void, [url: string]>(),
    refresh: jest.fn<void, []>(),
    back: jest.fn<void, []>(),
    prefetch: jest.fn<void, [url: string]>(),
  });
  nav.usePathname.mockReturnValue("/");
  nav.useSearchParams.mockReturnValue(new URLSearchParams());
}
