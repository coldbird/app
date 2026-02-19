/**
 * Test utilities barrel export.
 *
 * Import in test files via: import { buildMailbox, mockSession } from "@/test-utils";
 */

export {
  buildCustomer,
  buildDomain,
  buildMailbox,
  buildSequencer,
  buildWarmupStrategy,
  buildVirtualProfile,
  buildBooking,
  buildHealthSettings,
  buildSuccessResult,
  buildErrorResult,
  resetFactoryCounter,
} from "./factories";

export {
  mockSession,
  mockNoSession,
  expectActionSuccess,
  expectActionError,
  expectFieldErrors,
} from "./action-helpers";
