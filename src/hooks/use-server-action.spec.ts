/**
 * useServerAction Hook Tests
 *
 * Tests for the useServerAction hook — toast, router refresh, redirects, callbacks.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { renderHook, act } from "@testing-library/react";

jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>() },
}));

import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useServerAction } from "@/hooks/use-server-action";

/* ── Setup ────────────────────────────────────────────────────────────────── */

const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock<any>).mockReturnValue({
    push: mockPush,
    replace: jest.fn<any>(),
    refresh: mockRefresh,
    back: jest.fn<any>(),
    prefetch: jest.fn<any>(),
  });
});

/* ── Tests ────────────────────────────────────────────────────────────────── */

describe("useServerAction", () => {
  it("should show success toast and refresh on successful action", async () => {
    const { result } = renderHook(() => useServerAction());

    await act(async () => {
      result.current.execute(async () => ({ success: true }));
    });

    expect(toast.success).toHaveBeenCalledWith("Done.");
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("should show error toast on failed action", async () => {
    const { result } = renderHook(() => useServerAction());

    await act(async () => {
      result.current.execute(async () => ({ success: false, error: "Something broke." }));
    });

    expect(toast.error).toHaveBeenCalledWith("Something broke.");
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("should use default error message when error is not provided", async () => {
    const { result } = renderHook(() => useServerAction());

    await act(async () => {
      result.current.execute(async () => ({ success: false }));
    });

    expect(toast.error).toHaveBeenCalledWith("Something went wrong.");
  });

  it("should push to redirectTo instead of refreshing on success", async () => {
    const { result } = renderHook(() =>
      useServerAction({ redirectTo: "/dashboard" }),
    );

    await act(async () => {
      result.current.execute(async () => ({ success: true }));
    });

    expect(mockPush).toHaveBeenCalledWith("/dashboard");
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("should use custom success message", async () => {
    const { result } = renderHook(() =>
      useServerAction({ successMessage: "Created!" }),
    );

    await act(async () => {
      result.current.execute(async () => ({ success: true }));
    });

    expect(toast.success).toHaveBeenCalledWith("Created!");
  });

  it("should use custom error message override", async () => {
    const { result } = renderHook(() =>
      useServerAction({ errorMessage: "Custom error." }),
    );

    await act(async () => {
      result.current.execute(async () => ({
        success: false,
        error: "Original error.",
      }));
    });

    expect(toast.error).toHaveBeenCalledWith("Custom error.");
  });

  it("should call onSuccess callback after successful action", async () => {
    const onSuccess = jest.fn<any>();
    const { result } = renderHook(() => useServerAction({ onSuccess }));

    await act(async () => {
      result.current.execute(async () => ({ success: true }));
    });

    expect(onSuccess).toHaveBeenCalled();
  });

  it("should not call onSuccess callback on failure", async () => {
    const onSuccess = jest.fn<any>();
    const { result } = renderHook(() => useServerAction({ onSuccess }));

    await act(async () => {
      result.current.execute(async () => ({ success: false, error: "Nope" }));
    });

    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("should skip refresh when refresh option is false", async () => {
    const { result } = renderHook(() =>
      useServerAction({ refresh: false }),
    );

    await act(async () => {
      result.current.execute(async () => ({ success: true }));
    });

    expect(toast.success).toHaveBeenCalledWith("Done.");
    expect(mockRefresh).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("should return isPending as false when idle", () => {
    const { result } = renderHook(() => useServerAction());

    expect(result.current.isPending).toBe(false);
  });
});
