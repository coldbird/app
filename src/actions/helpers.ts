"use server";

import type { ActionResult } from "@/types";
import type { z } from "zod";
import { auth } from "@/lib/auth";

/**
 * Converts Zod issue array into a { field: string[] } map for form consumption.
 */
function extractFieldErrors(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of issues) {
    const field = issue.path[0]?.toString();
    if (field) {
      fieldErrors[field] = fieldErrors[field] || [];
      fieldErrors[field].push(issue.message);
    }
  }
  return fieldErrors;
}

/**
 * Generic validate-then-execute helper for Server Actions that receive FormData.
 *
 * @param schema  Zod schema to parse against
 * @param rawData Plain object extracted from FormData
 * @param onValid Callback invoked with the validated data
 */
export async function withValidation<S extends z.ZodTypeAny, T = void>(
  schema: S,
  rawData: unknown,
  onValid: (data: z.infer<S>) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(rawData);
  if (!parsed.success) {
    return {
      success: false,
      error: "Validation failed.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }
  return onValid(parsed.data);
}

/**
 * Auth guard helper for Server Actions.
 * Gets the session, checks for authenticated user, and passes userId to callback.
 */
export async function withAuth<T = void>(
  onAuthed: (userId: string) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Not authenticated." };
  }
  return onAuthed(session.user.id);
}

/**
 * Combined auth + validation helper for Server Actions.
 * Gets auth session, validates input with Zod, and passes both data and userId.
 */
export async function withAuthValidation<S extends z.ZodTypeAny, T = void>(
  schema: S,
  rawData: unknown,
  onValid: (data: z.infer<S>, userId: string) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Not authenticated." };
  }
  const parsed = schema.safeParse(rawData);
  if (!parsed.success) {
    return {
      success: false,
      error: "Validation failed.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }
  return onValid(parsed.data, session.user.id);
}
