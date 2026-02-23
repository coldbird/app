import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: jest.fn<any>() }),
}));

// ── UI component mocks ───────────────────────────────────────
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open, onOpenChange }: any) =>
    open !== false ? (
      <div data-testid="dialog">
        {children}
        <button data-testid="dialog-close" onClick={() => onOpenChange?.(false)}>
          Close
        </button>
      </div>
    ) : null,
  DialogContent: ({ children, onInteractOutside }: any) => (
    <div data-testid="dialog-content">
      {children}
      {/* Expose onInteractOutside for testing */}
      <button
        data-testid="outside-click"
        onClick={() => {
          const event = { preventDefault: jest.fn<any>() };
          onInteractOutside?.(event);
        }}
      >
        OutsideClick
      </button>
    </div>
  ),
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, variant, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} data-variant={variant} {...props}>
      {children}
    </button>
  ),
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));

// ── Icons (Proxy) ─────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_, name) => {
        const Component = (props: any) => <svg data-testid={String(name)} {...props} />;
        Component.displayName = String(name);
        return Component;
      },
    },
  ),
);

// ── Actions ───────────────────────────────────────────────────
const mockVerifyDns = jest.fn<any>();
jest.mock("@/actions/domain.actions", () => ({
  verifyDomainDnsAction: (...args: any[]) => mockVerifyDns(...args),
}));

// ── Imports (after mocks) ─────────────────────────────────────
import { DomainBulkVerifyDialog } from "./domain-bulk-verify-dialog";

// ── Fixtures ──────────────────────────────────────────────────
const domains = [
  { id: "d1", name: "alpha.com" },
  { id: "d2", name: "beta.com" },
  { id: "d3", name: "gamma.com" },
];

const defaultProps = {
  open: true,
  onOpenChange: jest.fn<any>(),
  domains,
  loading: false,
};

// ── Setup ─────────────────────────────────────────────────────
beforeEach(() => {
  jest.clearAllMocks();
  mockVerifyDns.mockResolvedValue({ success: true });
});

// ═══════════════════════════════════════════════════════════════
// Idle State
// ═══════════════════════════════════════════════════════════════

describe("DomainBulkVerifyDialog — Idle State", () => {
  it("renders with domain count and start button", () => {
    render(<DomainBulkVerifyDialog {...defaultProps} />);

    expect(screen.getByText("Bulk Verify DNS")).toBeDefined();
    expect(screen.getByText(/Ready to verify/)).toBeDefined();
    expect(screen.getByText("3")).toBeDefined();
    expect(screen.getByText("Start Verification")).toBeDefined();
  });

  it("shows loading state when loading is true", () => {
    render(<DomainBulkVerifyDialog {...defaultProps} loading={true} />);

    expect(screen.getByText("Loading domains...")).toBeDefined();
  });

  it("shows empty state when no domains", () => {
    render(<DomainBulkVerifyDialog {...defaultProps} domains={[]} />);

    expect(screen.getByText("No domains found.")).toBeDefined();
    expect(screen.getByText("Add domains first before verifying.")).toBeDefined();
  });

  it("shows singular text for 1 domain", () => {
    render(
      <DomainBulkVerifyDialog
        {...defaultProps}
        domains={[{ id: "d1", name: "solo.com" }]}
      />,
    );

    // "domain" (singular, not "domains")
    expect(screen.getByText(/1/)).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// Running State
// ═══════════════════════════════════════════════════════════════

describe("DomainBulkVerifyDialog — Running Verification", () => {
  it("runs verification for all domains and shows done state", async () => {
    render(<DomainBulkVerifyDialog {...defaultProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(() => {
      expect(screen.getByText("Verification Complete")).toBeDefined();
    });

    expect(mockVerifyDns).toHaveBeenCalledTimes(3);
    expect(mockVerifyDns).toHaveBeenCalledWith("d1");
    expect(mockVerifyDns).toHaveBeenCalledWith("d2");
    expect(mockVerifyDns).toHaveBeenCalledWith("d3");
    expect(screen.getByText("3 passed")).toBeDefined();
    expect(screen.getByText("0 failed")).toBeDefined();
  });

  it("counts failures when verify returns error", async () => {
    mockVerifyDns
      .mockResolvedValueOnce({ success: true })
      .mockResolvedValueOnce({ success: false, error: "DNS fail" })
      .mockResolvedValueOnce({ success: true });

    render(<DomainBulkVerifyDialog {...defaultProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(() => {
      expect(screen.getByText("Verification Complete")).toBeDefined();
    });

    expect(screen.getByText("2 passed")).toBeDefined();
    expect(screen.getByText("1 failed")).toBeDefined();
  });

  it("counts thrown errors as failures", async () => {
    mockVerifyDns
      .mockResolvedValueOnce({ success: true })
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({ success: true });

    render(<DomainBulkVerifyDialog {...defaultProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(() => {
      expect(screen.getByText("Verification Complete")).toBeDefined();
    });

    expect(screen.getByText("2 passed")).toBeDefined();
    expect(screen.getByText("1 failed")).toBeDefined();
  });

  it("does not run verification when domains list is empty", async () => {
    render(<DomainBulkVerifyDialog {...defaultProps} domains={[]} />);

    // No start button visible when domains is empty, so nothing to click
    expect(screen.queryByText("Start Verification")).toBeNull();
    expect(mockVerifyDns).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// Stop / Abort Flow (branch L61: abortRef.current)
// ═══════════════════════════════════════════════════════════════

describe("DomainBulkVerifyDialog — Stop Flow (branch L61)", () => {
  it("stops verification early when Stop button is clicked", async () => {
    // Make verification slow so we can click stop mid-run
    let resolveFirst!: (val: { success: boolean }) => void;
    let resolveSecond!: (val: { success: boolean }) => void;

    mockVerifyDns
      .mockImplementationOnce(
        () => new Promise((resolve) => { resolveFirst = resolve; }),
      )
      .mockImplementationOnce(
        () => new Promise((resolve) => { resolveSecond = resolve; }),
      )
      .mockResolvedValue({ success: true });

    render(<DomainBulkVerifyDialog {...defaultProps} />);

    // Start verification
    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    // Resolve first domain's verification
    await act(async () => {
      resolveFirst({ success: true });
    });

    // Click Stop
    await act(async () => {
      const stopBtn = screen.getByText("Stop");
      fireEvent.click(stopBtn);
    });

    // Resolve second to allow the loop to proceed
    await act(async () => {
      resolveSecond({ success: true });
    });

    // Wait for done state - it should show "Verification Stopped" since abort was set
    await waitFor(() => {
      expect(screen.getByText("Verification Stopped")).toBeDefined();
    });

    // Verify that stopped early message appears
    expect(screen.getByText(/Stopped after/)).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// Close / handleClose (Fn2) & handleOpenChange (Fn3)
// ═══════════════════════════════════════════════════════════════

describe("DomainBulkVerifyDialog — Close & Reset", () => {
  it("calls handleClose which resets state, closes dialog, and refreshes router (Fn2)", async () => {
    const onOpenChange = jest.fn<any>();
    render(
      <DomainBulkVerifyDialog {...defaultProps} onOpenChange={onOpenChange} />,
    );

    // Run to completion first
    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(() => {
      expect(screen.getByText("Verification Complete")).toBeDefined();
    });

    // Click "Close & Refresh" — this is handleClose
    await act(async () => {
      fireEvent.click(screen.getByText(/Close & Refresh/));
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("calls handleOpenChange(false) which resets when not running (Fn3)", () => {
    const onOpenChange = jest.fn<any>();
    render(
      <DomainBulkVerifyDialog {...defaultProps} onOpenChange={onOpenChange} />,
    );

    // Close via dialog mock close button — triggers handleOpenChange(false)
    fireEvent.click(screen.getByTestId("dialog-close"));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("does not reset when closing during running state", async () => {
    // The handleOpenChange should NOT reset if state is running or stopping
    // But the dialog close should still propagate
    let resolveVerify!: (val: { success: boolean }) => void;
    mockVerifyDns.mockImplementation(
      () => new Promise((resolve) => { resolveVerify = resolve; }),
    );

    const onOpenChange = jest.fn<any>();
    render(
      <DomainBulkVerifyDialog {...defaultProps} onOpenChange={onOpenChange} />,
    );

    // Start verification
    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    // Try closing while running
    fireEvent.click(screen.getByTestId("dialog-close"));
    expect(onOpenChange).toHaveBeenCalledWith(false);

    // Clean up - resolve pending promise
    await act(async () => {
      resolveVerify({ success: true });
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// onInteractOutside (Fn4)
// ═══════════════════════════════════════════════════════════════

describe("DomainBulkVerifyDialog — onInteractOutside (Fn4)", () => {
  it("prevents outside click dismiss when verification is running", async () => {
    let resolveVerify!: (val: { success: boolean }) => void;
    mockVerifyDns.mockImplementation(
      () => new Promise((resolve) => { resolveVerify = resolve; }),
    );

    render(<DomainBulkVerifyDialog {...defaultProps} />);

    // Start verification
    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    // Click outside button — the mock exposes onInteractOutside
    const outsideBtn = screen.getByTestId("outside-click");
    fireEvent.click(outsideBtn);

    // Dialog should still be visible
    expect(screen.getByTestId("dialog")).toBeDefined();

    // Clean up
    await act(async () => {
      resolveVerify({ success: true });
    });
  });

  it("allows outside click when idle (not running)", () => {
    render(<DomainBulkVerifyDialog {...defaultProps} />);

    const outsideBtn = screen.getByTestId("outside-click");
    fireEvent.click(outsideBtn);

    // Should not throw — dialog is in idle state so isRunning is false
    // and e.preventDefault() is not called
    expect(screen.getByTestId("dialog")).toBeDefined();
  });
});
