/**
 * Test utilities for Server Action testing.
 *
 * Provides helpers to mock auth sessions and assert ActionResult shapes
 * without repeating boilerplate in every .spec.ts file.
 */

import type { ActionResult } from "@/types";

/* ── Session Mocking ──────────────────────────────────────────────────────── */

/**
 * Mock the auth() function from @/lib/auth to return a valid session.
 * Call this in beforeEach when testing actions that use withAuth / withAuthValidation.
 *
 * @param userId  The user ID to inject. Defaults to "user_1".
 *
 * @example
 * ```ts
 * jest.mock("@/lib/auth");
 * import { mockSession } from "@/test-utils";
 *
 * beforeEach(() => {
 *   mockSession("user_42");
 * });
 * ```
 */
export function mockSession(userId = "user_1"): void {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const authModule = require("@/lib/auth") as { auth: jest.Mock };
  authModule.auth.mockResolvedValue({
    user: { id: userId, email: "test@example.com", name: "Test User" },
    expires: new Date(Date.now() + 86_400_000).toISOString(),
  });
}

/**
 * Mock the auth() function to return null (unauthenticated).
 */
export function mockNoSession(): void {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const authModule = require("@/lib/auth") as { auth: jest.Mock };
  authModule.auth.mockResolvedValue(null);
}

/* ── ActionResult Assertions ──────────────────────────────────────────────── */

/**
 * Assert that an ActionResult is a success with optional data check.
 */
export function expectActionSuccess<T>(
  result: ActionResult<T>,
  expectedData?: T,
): void {
  expect(result.success).toBe(true);
  expect(result.error).toBeUndefined();
  expect(result.fieldErrors).toBeUndefined();
  if (expectedData !== undefined) {
    expect(result.data).toEqual(expectedData);
  }
}

/**
 * Assert that an ActionResult is an error with optional message check.
 */
export function expectActionError<T>(
  result: ActionResult<T>,
  expectedError?: string,
): void {
  expect(result.success).toBe(false);
  if (expectedError) {
    expect(result.error).toBe(expectedError);
  }
}

/**
 * Assert that an ActionResult has field-level validation errors.
 */
export function expectFieldErrors<T>(
  result: ActionResult<T>,
  fields: string[],
): void {
  expect(result.success).toBe(false);
  expect(result.fieldErrors).toBeDefined();
  for (const field of fields) {
    expect(result.fieldErrors?.[field]).toBeDefined();
    expect(result.fieldErrors?.[field]?.length).toBeGreaterThan(0);
  }
}
