/**
 * Final coverage gaps for DomainProviderListClient.
 *
 * Targets: delete callback, edit dialog open
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";

// ── Navigation ────────────────────────────────────────────────
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: jest.fn<any>() }),
  usePathname: () => "/dashboard/domain-providers",
  useSearchParams: () => new URLSearchParams(),
}));

// ── Sonner mock ───────────────────────────────────────────────
const mockToast = { success: jest.fn<any>(), error: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ── Action mocks ──────────────────────────────────────────────
const mockDeleteAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockRevalidateAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/domain-provider.actions", () => ({
  deleteDomainProviderAction: (...args: any[]) => mockDeleteAction(...args),
  revalidateDomainProviderAction: (...args: any[]) => mockRevalidateAction(...args),
}));

// ── Shared component mocks ───────────────────────────────────
jest.mock("@/components/shared", () => ({
  ConfirmDeleteDialog: ({ open, onConfirm, title, description, onOpenChange }: any) =>
    open ? (
      <div data-testid="confirm-delete-dialog">
        <p>{title}</p>
        <p>{description}</p>
        <button data-testid="confirm-delete-btn" onClick={onConfirm}>Confirm</button>
        <button data-testid="cancel-delete-btn" onClick={() => onOpenChange(false)}>Cancel</button>
      </div>
    ) : null,
  EmptyState: ({ title, description, actionLabel, onAction }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      <p>{description}</p>
      <button onClick={onAction}>{actionLabel}</button>
    </div>
  ),
}));

// ── Sub-component mocks ──────────────────────────────────────
jest.mock("@/components/domain-providers/domain-provider-table", () => ({
  DomainProviderTable: ({ providers, onRevalidate, onDelete }: any) => (
    <div data-testid="domain-provider-table">
      {providers.map((p: any) => (
        <div key={p.id} data-testid={`provider-${p.id}`}>
          <span>{p.name}</span>
          <button data-testid={`revalidate-${p.id}`} onClick={() => onRevalidate(p.id)}>Revalidate</button>
          <button data-testid={`delete-${p.id}`} onClick={() => onDelete(p)}>Delete</button>
        </div>
      ))}
    </div>
  ),
}));
jest.mock("@/components/domain-providers/create-domain-provider-form", () => ({
  CreateDomainProviderForm: ({ onSuccess }: any) => (
    <div data-testid="create-form">
      <button data-testid="submit-form" onClick={onSuccess}>Submit</button>
    </div>
  ),
}));

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, ...p }: any) => <button onClick={onClick} {...p}>{children}</button>,
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children, ...p }: any) => <div {...p}>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardAction: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => <div data-testid="dialog" data-open={String(!!open)}>{children}</div>,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));

// ── Hook mock ─────────────────────────────────────────────────
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));

// ── Icon stubs ────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, { get: (_t, name) => (props: any) => <svg data-testid={`icon-${String(name)}`} {...props} /> }),
);

beforeEach(() => {
  jest.clearAllMocks();
});

describe("DomainProviderListClient", () => {
  let DomainProviderListClient: any;

  beforeEach(async () => {
    DomainProviderListClient = (await import("./domain-provider-list-client")).DomainProviderListClient;
  });

  const providerStubs = [
    { id: "dp1", name: "GoDaddy Prod", type: "GODADDY", status: "ACTIVE", apiKey: "k1", lastValidatedAt: null, createdAt: "2026-01-01" },
    { id: "dp2", name: "GoDaddy Dev", type: "GODADDY", status: "INVALID", apiKey: "k2", lastValidatedAt: null, createdAt: "2026-01-02" },
  ];

  it("renders empty state when no providers", () => {
    render(<DomainProviderListClient providers={[]} />);
    expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    expect(screen.getByText("No domain providers yet")).toBeInTheDocument();
  });

  it("renders provider table when providers exist", () => {
    render(<DomainProviderListClient providers={providerStubs} />);
    expect(screen.getByTestId("domain-provider-table")).toBeInTheDocument();
    expect(screen.getByText("GoDaddy Prod")).toBeInTheDocument();
  });

  it("opens confirm delete dialog when delete button clicked", () => {
    render(<DomainProviderListClient providers={providerStubs} />);
    fireEvent.click(screen.getByTestId("delete-dp1"));
    expect(screen.getByTestId("confirm-delete-dialog")).toBeInTheDocument();
    expect(screen.getByText(/Delete domain provider/)).toBeInTheDocument();
  });

  it("executes delete action on confirm", async () => {
    render(<DomainProviderListClient providers={providerStubs} />);
    fireEvent.click(screen.getByTestId("delete-dp1"));
    await act(async () => {
      fireEvent.click(screen.getByTestId("confirm-delete-btn"));
    });
    expect(mockExecute).toHaveBeenCalled();
  });

  it("calls revalidate action", async () => {
    render(<DomainProviderListClient providers={providerStubs} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("revalidate-dp2"));
    });
    expect(mockExecute).toHaveBeenCalled();
  });

  it("closes delete dialog on cancel", () => {
    render(<DomainProviderListClient providers={providerStubs} />);
    fireEvent.click(screen.getByTestId("delete-dp1"));
    expect(screen.getByTestId("confirm-delete-dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("cancel-delete-btn"));
    expect(screen.queryByTestId("confirm-delete-dialog")).not.toBeInTheDocument();
  });

  it("renders Add Provider dialog trigger", () => {
    render(<DomainProviderListClient providers={providerStubs} />);
    expect(screen.getByText("Add Provider")).toBeInTheDocument();
  });
});
