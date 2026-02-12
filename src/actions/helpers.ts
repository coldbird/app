"use server";

import type { ActionResult } from "@/types";
import type { z } from "zod";

/**
 * Converts Zod issue array into a { field: string[] } map for form consumption.
 */
export function extractFieldErrors(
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
export async function withValidation<S extends z.ZodTypeAny>(
  schema: S,
  rawData: unknown,
  onValid: (data: z.infer<S>) => Promise<ActionResult>,
): Promise<ActionResult> {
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
