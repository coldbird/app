import { describe, it, expect, beforeEach, afterEach } from "@jest/globals";
import { renderHook, act } from "@testing-library/react";

// ─── Helpers ────────────────────────────────────────────────────────────────

let matchMediaListeners: Array<(e: { matches: boolean }) => void> = [];

function createMockMatchMedia(matches: boolean) {
  return (query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: (_event: string, cb: (e: { matches: boolean }) => void) => {
      matchMediaListeners.push(cb);
    },
    removeEventListener: (_event: string, cb: (e: { matches: boolean }) => void) => {
      matchMediaListeners = matchMediaListeners.filter((l) => l !== cb);
    },
    dispatchEvent: () => true,
  });
}

// ─── Tests ──────────────────────────────────────────────────────────────────

describe("useIsMobile", () => {
  const originalMatchMedia = window.matchMedia;
  const originalInnerWidth = window.innerWidth;

  beforeEach(() => {
    matchMediaListeners = [];
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    });
  });

  it("returns true when window.innerWidth < 768", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 500,
    });
    window.matchMedia = createMockMatchMedia(true) as unknown as typeof window.matchMedia;

    const { useIsMobile } = require("./use-mobile") as typeof import("./use-mobile");
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);
  });

  it("returns false when window.innerWidth >= 768", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1024,
    });
    window.matchMedia = createMockMatchMedia(false) as unknown as typeof window.matchMedia;

    const { useIsMobile } = require("./use-mobile") as typeof import("./use-mobile");
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);
  });

  it("updates when matchMedia change event fires", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1024,
    });
    window.matchMedia = createMockMatchMedia(false) as unknown as typeof window.matchMedia;

    const { useIsMobile } = require("./use-mobile") as typeof import("./use-mobile");
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);

    // Simulate resize below breakpoint
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 500,
    });

    act(() => {
      for (const listener of matchMediaListeners) {
        listener({ matches: true });
      }
    });

    expect(result.current).toBe(true);
  });

  it("cleans up listener on unmount", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1024,
    });
    window.matchMedia = createMockMatchMedia(false) as unknown as typeof window.matchMedia;

    const { useIsMobile } = require("./use-mobile") as typeof import("./use-mobile");
    const { result, unmount } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);

    const listenerCountBefore = matchMediaListeners.length;
    unmount();
    expect(matchMediaListeners.length).toBeLessThan(listenerCountBefore);
  });
});
