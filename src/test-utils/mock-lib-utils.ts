/**
 * Centralized mock for @/lib/utils.
 *
 * Provides stub implementations of all utility functions exported from lib/utils.
 * Each function has a minimal but functional implementation so tests work
 * without the real utility code.
 *
 * Usage in jest.setup.ts:
 *   jest.mock("@/lib/utils", () => require("@/test-utils/mock-lib-utils"));
 */

function cn(...args: ReadonlyArray<string | boolean | undefined | null>): string {
  return args.filter(Boolean).join(" ");
}

function errorFallback(error: string | undefined | null, fallback: string): string {
  return error || fallback;
}

function boolText(condition: boolean, trueText: string, falseText: string): string {
  return condition ? trueText : falseText;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part: string) => part[0])
    .join("")
    .toUpperCase();
}

function generateSecurePassword(): string {
  return "SecurePass123!";
}

const downloadFileATag = jest.fn<void, [url: string, filename: string]>();

module.exports = {
  cn,
  errorFallback,
  boolText,
  getInitials,
  generateSecurePassword,
  downloadFileATag,
};
