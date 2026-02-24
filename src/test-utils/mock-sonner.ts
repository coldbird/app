/**
 * Centralized mock for the `sonner` toast library.
 *
 * Provides jest.fn() stubs for all toast methods so tests can assert
 * toast calls without the real toast UI.
 *
 * Usage in jest.setup.ts:
 *   jest.mock("sonner", () => require("@/test-utils/mock-sonner"));
 *
 * In tests:
 *   import { toast } from "sonner";
 *   expect(toast.success).toHaveBeenCalledWith("Saved!");
 */

const mockToast = Object.assign(jest.fn<void, [message: string]>(), {
  success: jest.fn<void, [message: string]>(),
  error: jest.fn<void, [message: string]>(),
  warning: jest.fn<void, [message: string]>(),
  info: jest.fn<void, [message: string]>(),
  loading: jest.fn<void, [message: string]>(),
  dismiss: jest.fn<void, []>(),
  promise: jest.fn<void, [promise: Promise<unknown>]>(),
});

module.exports = { toast: mockToast };
