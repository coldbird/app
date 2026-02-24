/**
 * Centralized mock for @/hooks/use-server-action.
 *
 * Provides a default `useServerAction` stub that returns a no-op executor.
 * Tests can customize via `mockUseServerAction()` or by directly importing
 * and overriding the mock.
 *
 * Usage in jest.setup.ts:
 *   jest.mock("@/hooks/use-server-action", () => require("@/test-utils/mock-use-server-action"));
 *
 * Customizing in a test:
 *   import { useServerAction } from "@/hooks/use-server-action";
 *   const mockedUseServerAction = useServerAction as jest.Mock;
 *   mockedUseServerAction.mockReturnValue({ execute: jest.fn(), isPending: true });
 */

interface ServerActionOptions {
  readonly onSuccess?: (data: unknown) => void;
  readonly onError?: (error: string) => void;
}

interface ServerActionReturn {
  readonly execute: jest.Mock;
  readonly isPending: boolean;
  readonly result: null;
}

const useServerAction = jest.fn<ServerActionReturn, [ServerActionOptions?]>(
  () => ({
    execute: jest.fn<void, unknown[]>(),
    isPending: false,
    result: null,
  }),
);

module.exports = { useServerAction };
