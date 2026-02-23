/**
 * Unit tests for src/actions/helpers.ts
 *
 * Tests the three core action helpers: withValidation, withAuth, withAuthValidation.
 * These are the foundational wrappers that every server action uses.
 *
 * Breaking Point Analysis:
 * - If these helpers break, ALL server actions in the codebase fail.
 * - Auth flow, validation flow, and combined flow are all critical paths.
 */

import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import { z } from "zod";
import type { ActionResult } from "@/types";

/* ── Mock @/lib/auth before import ────────────────────────────────────────── */

interface MockSession {
  user: { id: string; email: string; name: string } | { email: string } | null;
  expires?: string;
}

const mockAuth = jest.fn<() => Promise<MockSession | null>>();
jest.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

import { withValidation, withAuth, withAuthValidation } from "./helpers";

/* ── Helpers ──────────────────────────────────────────────────────────────── */

function mockAuthenticatedSession(userId = "user_1"): void {
  mockAuth.mockResolvedValue({
    user: { id: userId, email: "test@example.com", name: "Test User" },
    expires: new Date(Date.now() + 86_400_000).toISOString(),
  });
}

function mockUnauthenticatedSession(): void {
  mockAuth.mockResolvedValue(null);
}

function expectSuccess<T>(result: ActionResult<T>): void {
  expect(result.success).toBe(true);
  expect(result.error).toBeUndefined();
  expect(result.fieldErrors).toBeUndefined();
}

function expectError<T>(result: ActionResult<T>, expectedError?: string): void {
  expect(result.success).toBe(false);
  if (expectedError) {
    expect(result.error).toBe(expectedError);
  }
}

function expectHasFieldErrors<T>(result: ActionResult<T>, fields: string[]): void {
  expect(result.success).toBe(false);
  expect(result.fieldErrors).toBeDefined();
  for (const field of fields) {
    expect(result.fieldErrors?.[field]).toBeDefined();
    expect(result.fieldErrors?.[field]?.length).toBeGreaterThan(0);
  }
}

/* ── Test Schema ──────────────────────────────────────────────────────────── */

const testSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
});

type TestData = z.infer<typeof testSchema>;

/* ── withValidation ───────────────────────────────────────────────────────── */

describe("withValidation", () => {
  it("should call onValid with parsed data when input is valid", async () => {
    // Arrange
    const validInput = { name: "John", email: "john@example.com" };
    const onValid = jest.fn(
      async (_data: TestData): Promise<ActionResult<string>> =>
        ({ success: true, data: "created" }),
    );

    // Act
    const result = await withValidation(testSchema, validInput, onValid);

    // Assert
    expect(onValid).toHaveBeenCalledWith({ name: "John", email: "john@example.com" });
    expectSuccess(result);
  });

  it("should return fieldErrors when input is invalid", async () => {
    // Arrange
    const invalidInput = { name: "", email: "not-an-email" };
    const onValid = jest.fn(
      async (_data: TestData): Promise<ActionResult> => ({ success: true }),
    );

    // Act
    const result = await withValidation(testSchema, invalidInput, onValid);

    // Assert
    expect(onValid).not.toHaveBeenCalled();
    expectHasFieldErrors(result, ["name", "email"]);
    expect(result.error).toBe("Validation failed.");
  });

  it("should return fieldErrors for missing fields", async () => {
    // Arrange
    const emptyInput = {};
    const onValid = jest.fn(
      async (_data: TestData): Promise<ActionResult> => ({ success: true }),
    );

    // Act
    const result = await withValidation(testSchema, emptyInput, onValid);

    // Assert
    expect(onValid).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
    expect(result.fieldErrors).toBeDefined();
  });

  it("should ignore issues with empty path (path[0]?.toString() undefined branch)", async () => {
    // Arrange — use a schema whose refinement produces an issue with empty path
    const refinedSchema = z.object({
      a: z.string(),
      b: z.string(),
    }).refine((d) => d.a !== d.b, { message: "Must differ" });

    const input = { a: "same", b: "same" };
    const onValid = jest.fn(
      async (): Promise<ActionResult> => ({ success: true }),
    );

    // Act
    const result = await withValidation(refinedSchema, input, onValid);

    // Assert — the refine issue has path=[] so field key is empty → skipped by `if (field)`
    expect(result.success).toBe(false);
    expect(onValid).not.toHaveBeenCalled();
  });

  it("should pass through the ActionResult from onValid callback", async () => {
    // Arrange
    const validInput = { name: "Jane", email: "jane@example.com" };
    const onValid = jest.fn(
      async (_data: TestData): Promise<ActionResult> =>
        ({ success: false, error: "Duplicate entry" }),
    );

    // Act
    const result = await withValidation(testSchema, validInput, onValid);

    // Assert
    expectError(result, "Duplicate entry");
  });
});

/* ── withAuth ─────────────────────────────────────────────────────────────── */

describe("withAuth", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should call onAuthed with userId when session exists", async () => {
    // Arrange
    mockAuthenticatedSession("user_42");
    const onAuthed = jest.fn(
      async (_userId: string): Promise<ActionResult> => ({ success: true }),
    );

    // Act
    const result = await withAuth(onAuthed);

    // Assert
    expect(onAuthed).toHaveBeenCalledWith("user_42");
    expectSuccess(result);
  });

  it("should return auth error when session is null", async () => {
    // Arrange
    mockUnauthenticatedSession();
    const onAuthed = jest.fn(
      async (_userId: string): Promise<ActionResult> => ({ success: true }),
    );

    // Act
    const result = await withAuth(onAuthed);

    // Assert
    expect(onAuthed).not.toHaveBeenCalled();
    expectError(result, "Not authenticated.");
  });

  it("should return auth error when session.user is missing", async () => {
    // Arrange
    mockAuth.mockResolvedValue({ user: null });
    const onAuthed = jest.fn(
      async (_userId: string): Promise<ActionResult> => ({ success: true }),
    );

    // Act
    const result = await withAuth(onAuthed);

    // Assert
    expect(onAuthed).not.toHaveBeenCalled();
    expectError(result, "Not authenticated.");
  });

  it("should return auth error when session.user.id is missing", async () => {
    // Arrange
    mockAuth.mockResolvedValue({ user: { email: "test@example.com" } });
    const onAuthed = jest.fn(
      async (_userId: string): Promise<ActionResult> => ({ success: true }),
    );

    // Act
    const result = await withAuth(onAuthed);

    // Assert
    expect(onAuthed).not.toHaveBeenCalled();
    expectError(result, "Not authenticated.");
  });
});

/* ── withAuthValidation ───────────────────────────────────────────────────── */

describe("withAuthValidation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should call onValid with parsed data and userId when auth + validation pass", async () => {
    // Arrange
    mockAuthenticatedSession("user_99");
    const validInput = { name: "Test", email: "test@example.com" };
    const onValid = jest.fn(
      async (_data: TestData, _userId: string): Promise<ActionResult<string>> =>
        ({ success: true, data: "done" }),
    );

    // Act
    const result = await withAuthValidation(testSchema, validInput, onValid);

    // Assert
    expect(onValid).toHaveBeenCalledWith(
      { name: "Test", email: "test@example.com" },
      "user_99",
    );
    expectSuccess(result);
  });

  it("should return auth error before validation when unauthenticated", async () => {
    // Arrange
    mockUnauthenticatedSession();
    const invalidInput = { name: "", email: "bad" };
    const onValid = jest.fn(
      async (_data: TestData, _userId: string): Promise<ActionResult> =>
        ({ success: true }),
    );

    // Act
    const result = await withAuthValidation(testSchema, invalidInput, onValid);

    // Assert — auth check happens first, validation never reached
    expect(onValid).not.toHaveBeenCalled();
    expectError(result, "Not authenticated.");
    expect(result.fieldErrors).toBeUndefined();
  });

  it("should return fieldErrors when authenticated but validation fails", async () => {
    // Arrange
    mockAuthenticatedSession("user_1");
    const invalidInput = { name: "", email: "not-an-email" };
    const onValid = jest.fn(
      async (_data: TestData, _userId: string): Promise<ActionResult> =>
        ({ success: true }),
    );

    // Act
    const result = await withAuthValidation(testSchema, invalidInput, onValid);

    // Assert
    expect(onValid).not.toHaveBeenCalled();
    expectHasFieldErrors(result, ["name", "email"]);
  });

  it("should pass through error results from onValid callback", async () => {
    // Arrange
    mockAuthenticatedSession("user_1");
    const validInput = { name: "Test", email: "test@example.com" };
    const onValid = jest.fn(
      async (_data: TestData, _userId: string): Promise<ActionResult> =>
        ({ success: false, error: "Service layer error" }),
    );

    // Act
    const result = await withAuthValidation(testSchema, validInput, onValid);

    // Assert
    expectError(result, "Service layer error");
  });
});
