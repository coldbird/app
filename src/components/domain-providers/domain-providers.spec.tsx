import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";

// Mock useActionState
let mockFormState: any = { success: false };
const mockFormAction: any = jest.fn<any>();
jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>(() => [mockFormState, mockFormAction]),
  };
});

// Mock next/navigation
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: jest.fn<any>() }),
}));

// Mock sonner
jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>() },
}));

// UI mocks
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardAction: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  ),
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children }: any) => <span data-testid="badge">{children}</span>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children }: any) => <div data-testid="select">{children}</div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => (
    <option value={value}>{children}</option>
  ),
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children }: any) => <td>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children }: any) => <div data-testid="dialog">{children}</div>,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => (
    <button onClick={onClick}>{children}</button>
  ),
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
}));

// Icons
jest.mock("@tabler/icons-react", () => ({
  IconPlus: () => <svg data-testid="icon-plus" />,
  IconTrash: () => <svg />,
  IconRefresh: () => <svg />,
  IconDotsVertical: () => <svg />,
  IconCloudOff: () => <svg />,
}));

// Mock shared components
jest.mock("@/components/shared", () => ({
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      {onAction && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, title, onConfirm, onOpenChange }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <p>{title}</p>
        <button onClick={onConfirm}>Confirm</button>
        <button onClick={() => onOpenChange?.(false)}>Cancel</button>
      </div>
    ) : null,
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled}>
      {children}
    </button>
  ),
  FormErrorBanner: ({ state }: any) =>
    state?.error ? (
      <div data-testid="error-banner">{state.error}</div>
    ) : null,
  FieldError: ({ errors }: any) =>
    errors?.length ? <span>{errors[0]}</span> : null,
}));

// Mock useServerAction
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));

// Mock actions
jest.mock("@/actions/domain-provider.actions", () => ({
  createDomainProviderAction: jest.fn<any>(),
  deleteDomainProviderAction: jest.fn<any>(),
  revalidateDomainProviderAction: jest.fn<any>(),
}));

// Mock ui-constants
jest.mock("@/lib/ui-constants", () => ({
  DOMAIN_PROVIDER_TYPE_CONFIG: {
    GODADDY: { label: "GoDaddy", icon: "🌐", bg: "bg-blue-100" },
  } as Record<string, any>,
  DOMAIN_PROVIDER_STATUS_CONFIG: {
    VALID: { label: "Valid", bg: "bg-green-100" },
    INVALID: { label: "Invalid", bg: "bg-red-100" },
  } as Record<string, any>,
  DOMAIN_PROVIDER_TYPE_OPTIONS: ["GODADDY"],
}));

import { DomainProviderTable } from "./domain-provider-table";
import { DomainProviderListClient } from "./domain-provider-list-client";
import { CreateDomainProviderForm } from "./create-domain-provider-form";
import type { DomainProviderRow } from "@/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeProvider(overrides: Partial<DomainProviderRow> = {}): DomainProviderRow {
  return {
    id: "dp-1",
    name: "My GoDaddy",
    type: "GODADDY",
    status: "VALID",
    apiKey: "abcd1234efgh5678",
    lastValidatedAt: "2026-02-15T12:00:00.000Z",
    createdAt: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

beforeEach(() => {
  jest.clearAllMocks();
  mockFormState = { success: false };
});

// ===== DomainProviderTable =====

describe("DomainProviderTable", () => {
  const onRevalidate = jest.fn<any>();
  const onDelete = jest.fn<any>();

  it("renders table headers", () => {
    render(
      <DomainProviderTable
        providers={[]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
      />,
    );

    expect(screen.getByText("Name")).toBeDefined();
    expect(screen.getByText("Provider")).toBeDefined();
    expect(screen.getByText("Status")).toBeDefined();
    expect(screen.getByText("API Key")).toBeDefined();
    expect(screen.getByText("Last Validated")).toBeDefined();
  });

  it("renders provider row with masked API key", () => {
    const provider = makeProvider({ apiKey: "abcd1234efgh5678" });

    render(
      <DomainProviderTable
        providers={[provider]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
      />,
    );

    expect(screen.getByText("My GoDaddy")).toBeDefined();
    expect(screen.getByText("abcd••••5678")).toBeDefined();
  });

  it("shows type badge and status badge", () => {
    render(
      <DomainProviderTable
        providers={[makeProvider()]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
      />,
    );

    const badges = screen.getAllByTestId("badge");
    expect(badges.length).toBe(2);
    expect(screen.getByText("GoDaddy")).toBeDefined();
    expect(screen.getByText("Valid")).toBeDefined();
  });

  it('shows "Never" for null lastValidatedAt', () => {
    const provider = makeProvider({ lastValidatedAt: null });

    render(
      <DomainProviderTable
        providers={[provider]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
      />,
    );

    expect(screen.getByText("Never")).toBeDefined();
  });

  it("shows formatted date for non-null lastValidatedAt", () => {
    const provider = makeProvider({
      lastValidatedAt: "2026-02-15T12:00:00.000Z",
    });

    render(
      <DomainProviderTable
        providers={[provider]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
      />,
    );

    expect(screen.getByText("Feb 15, 2026")).toBeDefined();
  });

  it("calls onRevalidate when Revalidate dropdown item is clicked", () => {
    const provider = makeProvider();

    render(
      <DomainProviderTable
        providers={[provider]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
      />,
    );

    fireEvent.click(screen.getByText("Revalidate"));
    expect(onRevalidate).toHaveBeenCalledWith("dp-1");
  });

  it("calls onDelete when Delete dropdown item is clicked", () => {
    const provider = makeProvider();

    render(
      <DomainProviderTable
        providers={[provider]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
      />,
    );

    fireEvent.click(screen.getByText("Delete"));
    expect(onDelete).toHaveBeenCalledWith(provider);
  });
});

// ===== DomainProviderListClient =====

describe("DomainProviderListClient", () => {
  it("shows EmptyState when no providers", () => {
    render(<DomainProviderListClient providers={[]} />);

    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No domain providers yet")).toBeDefined();
  });

  it("shows Card with provider count when providers exist", () => {
    render(<DomainProviderListClient providers={[makeProvider()]} />);

    expect(screen.getByTestId("card")).toBeDefined();
    expect(screen.getByText(/1 total/)).toBeDefined();
  });

  it('shows "Add Provider" button', () => {
    render(<DomainProviderListClient providers={[makeProvider()]} />);

    const buttons = screen.getAllByText("Add Provider");
    expect(buttons.length).toBeGreaterThanOrEqual(1);
  });

  it("renders DomainProviderTable with providers", () => {
    render(
      <DomainProviderListClient providers={[makeProvider()]} />,
    );

    // The table renders the provider's name
    expect(screen.getByText("My GoDaddy")).toBeDefined();
  });
});

// ===== CreateDomainProviderForm =====

describe("CreateDomainProviderForm", () => {
  const onSuccess = jest.fn<any>();

  it("renders name input", () => {
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);

    expect(screen.getByText("Name")).toBeDefined();
    expect(
      screen.getByPlaceholderText("e.g. My GoDaddy Account"),
    ).toBeDefined();
  });

  it("renders type select", () => {
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);

    expect(screen.getByText("Provider")).toBeDefined();
    expect(screen.getByTestId("select")).toBeDefined();
  });

  it("renders apiKey and apiSecret inputs", () => {
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);

    expect(screen.getByText("API Key")).toBeDefined();
    expect(screen.getByPlaceholderText("Enter API key")).toBeDefined();
    expect(screen.getByText("API Secret")).toBeDefined();
    expect(screen.getByPlaceholderText("Enter API secret")).toBeDefined();
  });

  it('shows "Add Provider" submit button', () => {
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);

    const btn = screen.getByRole("button", { name: "Add Provider" });
    expect(btn).toBeDefined();
    expect(btn.getAttribute("type")).toBe("submit");
  });
});

// ===== DomainProviderListClient — interactions =====

describe("DomainProviderListClient — interactions", () => {
  it("opens confirm delete dialog when delete clicked", () => {
    render(<DomainProviderListClient providers={[makeProvider()]} />);

    fireEvent.click(screen.getByText("Delete"));

    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    expect(screen.getByText(/Delete domain provider/)).toBeDefined();
  });

  it("executes delete action on confirm", async () => {
    render(<DomainProviderListClient providers={[makeProvider()]} />);

    fireEvent.click(screen.getByText("Delete"));
    await act(async () => {
      fireEvent.click(screen.getByText("Confirm"));
    });

    expect(mockExecute).toHaveBeenCalled();
  });

  it("calls revalidate action", async () => {
    render(<DomainProviderListClient providers={[makeProvider()]} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Revalidate"));
    });

    expect(mockExecute).toHaveBeenCalled();
  });

  it("closes delete dialog on cancel", () => {
    render(<DomainProviderListClient providers={[makeProvider()]} />);

    fireEvent.click(screen.getByText("Delete"));
    expect(screen.getByTestId("delete-dialog")).toBeDefined();

    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainProviderTable — branch coverage (unknown type/status, short key)
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainProviderTable — branch coverage", () => {
  const onRevalidate = jest.fn<any>();
  const onDelete = jest.fn<any>();

  beforeEach(() => { jest.clearAllMocks(); });

  it("falls back for unknown provider type", () => {
    const provider = makeProvider({ type: "PORKBUN" });
    render(
      <DomainProviderTable
        providers={[provider]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
      />,
    );
    // fallback icon "?" and raw type as label
    expect(screen.getByText("?")).toBeDefined();
    expect(screen.getByText("PORKBUN")).toBeDefined();
  });

  it("falls back for unknown status", () => {
    const provider = makeProvider({ status: "EXPIRED" });
    render(
      <DomainProviderTable
        providers={[provider]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
      />,
    );
    expect(screen.getByText("EXPIRED")).toBeDefined();
  });

  it("masks short API key (length <= 8)", () => {
    const provider = makeProvider({ apiKey: "abc" });
    render(
      <DomainProviderTable
        providers={[provider]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
      />,
    );
    expect(screen.getByText("••••••••")).toBeDefined();
  });

  it("renders both type and status fallback bg classes", () => {
    const provider = makeProvider({ type: "UNKNOWN_TYPE", status: "UNKNOWN_STATUS" });
    render(
      <DomainProviderTable
        providers={[provider]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
      />,
    );
    expect(screen.getByText("?")).toBeDefined();
    expect(screen.getByText("UNKNOWN_TYPE")).toBeDefined();
    expect(screen.getByText("UNKNOWN_STATUS")).toBeDefined();
  });

  it("renders known type with proper icon and label", () => {
    const provider = makeProvider({ type: "GODADDY", status: "VALID" });
    render(
      <DomainProviderTable
        providers={[provider]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
      />,
    );
    expect(screen.getByText("GoDaddy")).toBeDefined();
    expect(screen.getByText("🌐")).toBeDefined();
    expect(screen.getByText("Valid")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// CreateDomainProviderForm — useActionState callback branches
// ═════════════════════════════════════════════════════════════════════════════

describe("CreateDomainProviderForm — action callback", () => {
  const onSuccess = jest.fn<any>();

  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
  });

  it("calls onSuccess when action returns success", async () => {
    let capturedCb: ((...args: unknown[]) => Promise<unknown>) | null = null;
    (React.useActionState as jest.Mock<any>).mockImplementation((cb: (...args: unknown[]) => Promise<unknown>) => {
      capturedCb = cb;
      return [mockFormState, mockFormAction];
    });
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);
    expect(capturedCb).toBeTruthy();
    const { createDomainProviderAction: mockCreateAction } = require("@/actions/domain-provider.actions");
    mockCreateAction.mockResolvedValue({ success: true });
    const fd = new FormData();
    const result = await capturedCb!({ success: false }, fd);
    expect(result).toEqual({ success: true });
    expect(onSuccess).toHaveBeenCalled();
  });

  it("does NOT call onSuccess when action fails", async () => {
    let capturedCb: ((...args: unknown[]) => Promise<unknown>) | null = null;
    (React.useActionState as jest.Mock<any>).mockImplementation((cb: (...args: unknown[]) => Promise<unknown>) => {
      capturedCb = cb;
      return [mockFormState, mockFormAction];
    });
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);
    const { createDomainProviderAction: mockCreateAction } = require("@/actions/domain-provider.actions");
    mockCreateAction.mockResolvedValue({ success: false, error: "Invalid" });
    const fd = new FormData();
    const result = await capturedCb!({ success: false }, fd);
    expect(result).toEqual({ success: false, error: "Invalid" });
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("shows field errors from state", () => {
    mockFormState = { success: false, fieldErrors: { name: ["Required"] } };
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);
    expect(screen.getByText("Required")).toBeDefined();
  });

  it("shows error banner from state", () => {
    mockFormState = { success: false, error: "Server error" };
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);
    expect(screen.getByTestId("error-banner")).toBeDefined();
    expect(screen.getByText("Server error")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainProviderListClient — EmptyState onAction coverage
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainProviderListClient — EmptyState onAction", () => {
  it("clicking add provider on empty state opens the create dialog", () => {
    render(<DomainProviderListClient providers={[]} />);
    // The EmptyState mock renders actionLabel button when onAction is provided
    fireEvent.click(screen.getByText("Add Provider"));
    // After clicking, the dialog should open showing the create form
    expect(screen.getByTestId("dialog")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainProviderListClient — handleCreate coverage
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainProviderListClient — handleCreate", () => {
  it("handleCreate closes dialog, refreshes router, and shows toast", async () => {
    let capturedCb: ((...args: unknown[]) => Promise<unknown>) | null = null;
    (React.useActionState as jest.Mock<any>).mockImplementation((cb: (...args: unknown[]) => Promise<unknown>) => {
      capturedCb = cb;
      return [mockFormState, mockFormAction];
    });

    const { createDomainProviderAction: mockCreateAction } = require("@/actions/domain-provider.actions");
    mockCreateAction.mockResolvedValue({ success: true });

    render(<DomainProviderListClient providers={[makeProvider()]} />);

    expect(capturedCb).toBeTruthy();
    await act(async () => {
      await capturedCb!({ success: false }, new FormData());
    });

    const { toast: toastMock } = require("sonner");
    expect(mockRefresh).toHaveBeenCalled();
    expect(toastMock.success).toHaveBeenCalledWith("Domain provider added.");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// CreateDomainProviderForm — branches L54, L55 (fieldErrors for type/apiKey)
// ═════════════════════════════════════════════════════════════════════════════

describe("CreateDomainProviderForm — field error branches", () => {
  const onSuccess = jest.fn<any>();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows field error for type field", () => {
    mockFormState = { success: false, fieldErrors: { type: ["Type is required"] } };
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);
    expect(screen.getByText("Type is required")).toBeDefined();
  });

  it("shows field error for apiKey field", () => {
    mockFormState = { success: false, fieldErrors: { apiKey: ["API key is required"] } };
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);
    expect(screen.getByText("API key is required")).toBeDefined();
  });

  it("shows field error for apiSecret field", () => {
    mockFormState = { success: false, fieldErrors: { apiSecret: ["API secret is required"] } };
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);
    expect(screen.getByText("API secret is required")).toBeDefined();
  });

  it("shows no field errors when state has no fieldErrors", () => {
    mockFormState = { success: false };
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);
    expect(screen.queryByText("is required")).toBeNull();
  });

});
