import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, act, waitFor } from "@testing-library/react";
import React from "react";

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children, onOpenAutoFocus }: any) => {
    // Simulate auto-focus callback on mount
    React.useEffect(() => { onOpenAutoFocus?.(); }, [onOpenAutoFocus]);
    return <div>{children}</div>;
  },
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogFooter: ({ children }: any) => <div data-testid="dialog-footer">{children}</div>,
}));
jest.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children, open }: any) =>
    open ? <div data-testid="alert-dialog">{children}</div> : null,
  AlertDialogAction: ({ children, onClick }: any) => (
    <button onClick={onClick}>{children}</button>
  ),
  AlertDialogCancel: ({ children }: any) => <button>{children}</button>,
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogDescription: ({ children }: any) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h2>{children}</h2>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, variant, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} data-variant={variant} {...props}>
      {children}
    </button>
  ),
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => (
    <div data-testid="progress" data-value={value} role="progressbar" />
  ),
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => (
    <span data-testid="badge" {...props}>{children}</span>
  ),
}));

// ── Icons ─────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () => ({
  IconCheck: () => <svg data-testid="icon-check" />,
  IconX: () => <svg data-testid="icon-x" />,
  IconLoader2: () => <svg data-testid="icon-loader" />,
  IconMail: () => <svg data-testid="icon-mail" />,
  IconCircleDashed: () => <svg data-testid="icon-circle-dashed" />,
}));

// ── Action mocks ──────────────────────────────────────────────
const mockGetLinks = jest.fn<any>();
const mockApplySingle = jest.fn<any>();
jest.mock("@/actions/warmup-strategy.actions", () => ({
  getStrategyMailboxLinksAction: (...args: any[]) => mockGetLinks(...args),
  applyStrategyToSingleMailboxAction: (...args: any[]) => mockApplySingle(...args),
}));

// ── Import ────────────────────────────────────────────────────
import { ApplyToAllDialog } from "./apply-to-all-dialog";

describe("ApplyToAllDialog", () => {
  const baseProps = {
    strategyId: "strat-1",
    strategyName: "Aggressive Warmup",
    open: true,
    onOpenChange: jest.fn<any>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    // Default: prevent auto-start crash in tests that don't care about phases
    mockGetLinks.mockResolvedValue({ success: false, error: "not configured" });
  });

  it("renders dialog title", () => {
    render(<ApplyToAllDialog {...baseProps} />);
    expect(screen.getByText("Apply to All Mailboxes")).toBeDefined();
  });

  it("renders strategy name in description", () => {
    render(<ApplyToAllDialog {...baseProps} />);
    // The description includes the strategy name in quotes
    const desc = screen.getByText(
      (_content, element) =>
        element?.tagName === "P" &&
        (element.textContent?.includes("Aggressive Warmup") ?? false),
    );
    expect(desc).toBeDefined();
  });

  it("renders Cancel button in footer when not done", () => {
    render(<ApplyToAllDialog {...baseProps} />);
    expect(screen.getByText("Cancel")).toBeDefined();
  });

  it("does not render when open is false", () => {
    render(<ApplyToAllDialog {...baseProps} open={false} />);
    expect(screen.queryByText("Apply to All Mailboxes")).toBeNull();
  });

  it("calls onOpenChange when Cancel is clicked", () => {
    const onOpenChange = jest.fn<any>();
    render(<ApplyToAllDialog {...baseProps} onOpenChange={onOpenChange} />);
    const cancelBtn = screen.getByText("Cancel");
    cancelBtn.click();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("renders dialog footer", () => {
    render(<ApplyToAllDialog {...baseProps} />);
    expect(screen.getByTestId("dialog-footer")).toBeDefined();
  });

  it("auto-starts on open and calls getLinks", async () => {
    mockGetLinks.mockResolvedValue({ success: true, data: [] });
    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} />);
    });
    // onOpenAutoFocus triggers handleDialogOpen which calls handleStart
    expect(mockGetLinks).toHaveBeenCalledWith("strat-1");
  });

  it("shows loadError when getLinks fails", async () => {
    mockGetLinks.mockResolvedValue({ success: false, error: "Network error" });
    render(<ApplyToAllDialog {...baseProps} />);
    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeDefined();
    });
  });

  it("shows default error when getLinks fails without error message", async () => {
    mockGetLinks.mockResolvedValue({ success: false });
    render(<ApplyToAllDialog {...baseProps} />);
    await waitFor(() => {
      expect(screen.getByText("Failed to fetch mailbox list.")).toBeDefined();
    });
  });

  it("processes links and shows success state", async () => {
    const links = [
      { linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" },
      { linkId: "l2", emailAddress: "b@test.com", sequencerType: "SMARTLEAD" },
    ];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle
      .mockResolvedValueOnce({ success: true, message: "Applied OK" })
      .mockResolvedValueOnce({ success: false, error: "Timeout" });

    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} />);
    });

    // After processing all, phase is "done"
    expect(screen.getByText("1 succeeded")).toBeDefined();
    expect(screen.getByText("1 failed")).toBeDefined();
    expect(screen.getByText("Done")).toBeDefined();
    expect(screen.getByText("a@test.com")).toBeDefined();
    expect(screen.getByText("b@test.com")).toBeDefined();
  });

  it("shows progress bar during running/done", async () => {
    const links = [{ linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" }];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle.mockResolvedValue({ success: true });
    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} />);
    });
    expect(screen.getByTestId("progress")).toBeDefined();
    expect(screen.getByText("100%")).toBeDefined();
  });

  it("shows success message when result has message", async () => {
    const links = [{ linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" }];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle.mockResolvedValue({ success: true, message: "CTD verified" });
    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} />);
    });
    expect(screen.getByText("CTD verified")).toBeDefined();
  });

  it("shows error message for failed links", async () => {
    const links = [{ linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" }];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle.mockResolvedValue({ success: false, error: "Rate limited" });
    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} />);
    });
    expect(screen.getByText("Rate limited")).toBeDefined();
  });

  it("shows 'Unknown error' for failed link without error message", async () => {
    const links = [{ linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" }];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle.mockResolvedValue({ success: false });
    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} />);
    });
    expect(screen.getByText("Unknown error")).toBeDefined();
  });
});
