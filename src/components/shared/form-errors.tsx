import type { ActionResult } from "@/types";

interface FormErrorBannerProps {
  /** The server action result state */
  state: ActionResult;
}

/**
 * Displays a top-level form error banner from server action results.
 * Shown only when there's a general error (not field-specific).
 * Replaces 6+ identical `rounded-md bg-destructive/10` blocks.
 */
export function FormErrorBanner({ state }: FormErrorBannerProps) {
  if (!state.error || state.fieldErrors) return null;

  return (
    <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
      {state.error}
    </div>
  );
}

interface FieldErrorProps {
  /** The field errors array from state.fieldErrors */
  errors?: string[];
}

/**
 * Displays a single field validation error message.
 * Replaces 6+ identical `text-sm text-destructive` field error blocks.
 */
export function FieldError({ errors }: FieldErrorProps) {
  if (!errors?.length) return null;

  return <p className="text-sm text-destructive">{errors[0]}</p>;
}
