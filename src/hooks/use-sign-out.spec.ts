import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { renderHook, act } from "@testing-library/react";

jest.mock("@/actions/auth.actions", () => ({ signOutAction: jest.fn() }));

import { useSignOut } from "./use-sign-out";
import { signOutAction } from "@/actions/auth.actions";

const mockSignOutAction = signOutAction as jest.MockedFunction<typeof signOutAction>;

describe("useSignOut", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should call the sign-out action and stay pending while the browser navigates away", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    mockSignOutAction.mockResolvedValue("/auth/login");
    const { result } = renderHook(() => useSignOut());

    await act(async () => { await result.current.signOut(); });

    expect(mockSignOutAction).toHaveBeenCalledTimes(1);
    expect(result.current.isPending).toBe(true);
  });

  it("should stop pending when the action fails", async () => {
    mockSignOutAction.mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useSignOut());

    await act(async () => { await result.current.signOut(); });

    expect(result.current.isPending).toBe(false);
  });
});
