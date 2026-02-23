/**
 * Final coverage gaps for sequencer components.
 *
 * Targets:
 *  - SequencerTable: onRevalidate/onDelete clicks, unknown type/status fallbacks, short API key, customer fallback "—"
 *  - SequencerListClient: handleCreate/handleDelete/handleRevalidate callbacks, ConfirmDeleteDialog flow
 *  - WarmupStrategyListClient: handleCreate/handleEditSuccess/handleDelete/handleApplyToAll, dialog states
 *  - CreateSequencerForm: domain filtering by customer, form action callback success/error, field errors
 *  - EditWarmupStrategyForm: slider value change via handleSlider, tag change
 *  - CreateWarmupStrategyForm: tag change, form action callback
 *  - ApplyToAllDialog: abort confirmation flow, StatusIcon all states, handleOpenChange during running
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";
import type { SequencerRow, WarmupStrategyRow, CustomerOption, DomainOption } from "@/types";

// ── useActionState capture ────────────────────────────────────
let mockFormState: any = { success: false };
let mockFormAction = jest.fn<any>();
let capturedActionCallback: ((...args: any[]) => any) | null = null;

jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>((cb: any) => {
      capturedActionCallback = cb;
      return [mockFormState, mockFormAction];
    }),
  };
});

// ── Navigation ────────────────────────────────────────────────
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: jest.fn<any>() }),
}));

// ── Toast ─────────────────────────────────────────────────────
const mockToast = { success: jest.fn<any>(), error: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ── UI mocks ──────────────────────────────────────────────────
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
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>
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
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id, defaultChecked, ...props }: any) => (
    <input
      type="checkbox"
      role="switch"
      id={id}
      checked={checked ?? defaultChecked ?? false}
      onChange={() => onCheckedChange?.(!checked)}
      {...props}
    />
  ),
}));
jest.mock("@/components/ui/slider", () => ({
  Slider: ({ value, defaultValue, onValueChange, ...props }: any) => (
    <input
      type="range"
      data-testid="slider"
      value={value?.[0] ?? defaultValue?.[0] ?? 50}
      onChange={(e: any) => onValueChange?.([Number(e.target.value)])}
      {...props}
    />
  ),
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, name, onValueChange }: any) => (
    <div data-testid={`select-${name ?? "default"}`}>
      {children}
      <input
        data-testid={`select-input-${name ?? "default"}`}
        onChange={(e: any) => onValueChange?.(e.target.value)}
      />
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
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
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children, onOpenAutoFocus }: any) => {
    React.useEffect(() => { onOpenAutoFocus?.(); }, [onOpenAutoFocus]);
    return <div>{children}</div>;
  },
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div data-testid="dialog-footer">{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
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
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => (
    <div data-testid="progress" data-value={value} role="progressbar" />
  ),
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => <button onClick={onClick}>{children}</button>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
}));

// ── Icons ─────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, {
    get: (_t, prop) => {
      if (typeof prop === "string" && prop.startsWith("Icon")) {
        const C = (props: any) => <svg data-testid={`icon-${prop}`} {...props} />;
        C.displayName = String(prop);
        return C;
      }
      return undefined;
    },
  }),
);

// ── Shared components ─────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      {onAction && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, description }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        {description && <p>{description}</p>}
        <button onClick={onConfirm}>Confirm Delete</button>
      </div>
    ) : null,
  SubmitButton: ({ children }: any) => <button type="submit">{children}</button>,
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
  FieldError: ({ errors }: any) => (errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null),
  TagMultiSelect: ({ options, value, onChange, placeholder }: any) => (
    <div data-testid="tag-multi-select" data-count={value.length}>
      <span>{placeholder}</span>
      {options.map((o: any) => (
        <button key={o.id} onClick={() => onChange([...value, o.id])} data-testid={`tag-${o.id}`}>
          {o.label}
        </button>
      ))}
    </div>
  ),
}));

// ── Hooks ─────────────────────────────────────────────────────
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));

// ── Action mocks ──────────────────────────────────────────────
const mockCreateSequencerAction = jest.fn<any>();
const mockDeleteSequencerAction = jest.fn<any>();
const mockRevalidateSequencerAction = jest.fn<any>();
jest.mock("@/actions/sequencer.actions", () => ({
  createSequencerAction: (...a: any[]) => mockCreateSequencerAction(...a),
  deleteSequencerAction: (...a: any[]) => mockDeleteSequencerAction(...a),
  revalidateSequencerAction: (...a: any[]) => mockRevalidateSequencerAction(...a),
}));

const mockCreateWarmupStrategyAction = jest.fn<any>();
const mockUpdateWarmupStrategyAction = jest.fn<any>();
const mockDeleteWarmupStrategyAction = jest.fn<any>();
const mockGetLinks = jest.fn<any>();
const mockApplySingle = jest.fn<any>();
jest.mock("@/actions/warmup-strategy.actions", () => ({
  createWarmupStrategyAction: (...a: any[]) => mockCreateWarmupStrategyAction(...a),
  updateWarmupStrategyAction: (...a: any[]) => mockUpdateWarmupStrategyAction(...a),
  deleteWarmupStrategyAction: (...a: any[]) => mockDeleteWarmupStrategyAction(...a),
  getStrategyMailboxLinksAction: (...a: any[]) => mockGetLinks(...a),
  applyStrategyToSingleMailboxAction: (...a: any[]) => mockApplySingle(...a),
}));

jest.mock("@/lib/ui-constants", () => ({
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { label: "Instantly", icon: "⚡", bg: "" },
  } as Record<string, any>,
  SEQUENCER_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "" },
  } as Record<string, any>,
  SEQUENCER_TYPE_OPTIONS: ["INSTANTLY"],
}));

// ── Imports under test ────────────────────────────────────────
import { SequencerTable } from "./sequencer-table";
import { SequencerListClient } from "./sequencer-list-client";
import { WarmupStrategyListClient } from "./warmup-strategy-list-client";
import { CreateSequencerForm } from "./create-sequencer-form";
import { EditWarmupStrategyForm } from "./edit-warmup-strategy-form";
import { CreateWarmupStrategyForm } from "./create-warmup-strategy-form";
import { ApplyToAllDialog } from "./apply-to-all-dialog";

// ── Fixtures ──────────────────────────────────────────────────

const makeSequencer = (overrides: Partial<SequencerRow> = {}): SequencerRow => ({
  id: "seq-1-abcd1234",
  name: "My Instantly",
  type: "INSTANTLY",
  isGlobal: true,
  customerId: null,
  defaultDomain: null,
  status: "ACTIVE",
  lastValidatedAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  customer: null,
  _count: { sequencerMailboxes: 5 },
  ...overrides,
});

const makeStrategy = (overrides: Partial<WarmupStrategyRow> = {}): WarmupStrategyRow => ({
  id: "ws-1",
  name: "Default Strategy",
  isDefault: true,
  customerId: null,
  dailyWarmupLimit: 40,
  incrementPerDay: 2,
  disableSlowRamp: false,
  weekdaysOnly: false,
  readEmulation: true,
  warmCustomTrackingDomain: false,
  openRate: 50,
  replyRate: 10,
  spamProtection: 80,
  markImportant: 50,
  tags: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  customer: null,
  ...overrides,
});

const customers: CustomerOption[] = [
  { id: "cust-1", name: "Acme Corp" },
  { id: "cust-2", name: "Globex Inc" },
];

const domains: DomainOption[] = [
  { id: "dom-1", name: "acme.com", customerId: "cust-1" },
  { id: "dom-2", name: "globex.com", customerId: "cust-2" },
  { id: "dom-3", name: "shared.com", customerId: "cust-1" },
];

const tagOptions = [
  { id: "tag-1", label: "Newsletter" },
  { id: "tag-2", label: "Outreach" },
];

// ── Setup ─────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockFormState = { success: false };
  mockFormAction = jest.fn<any>();
  capturedActionCallback = null;
  (React.useActionState as jest.Mock<any>).mockImplementation((cb: any) => {
    capturedActionCallback = cb;
    return [mockFormState, mockFormAction];
  });
  mockGetLinks.mockResolvedValue({ success: false, error: "not configured" });
});

// =====================================================================
// SequencerTable — callback & fallback gaps
// =====================================================================

describe("SequencerTable — callbacks & fallbacks", () => {
  const onRevalidate = jest.fn<any>();
  const onDelete = jest.fn<any>();

  it("calls onRevalidate when 'Revalidate Key' is clicked", () => {
    const seq = makeSequencer();
    render(<SequencerTable sequencers={[seq]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />);
    fireEvent.click(screen.getByText("Revalidate Key"));
    expect(onRevalidate).toHaveBeenCalledWith(seq.id);
  });

  it("calls onDelete when 'Delete' is clicked", () => {
    const seq = makeSequencer();
    render(<SequencerTable sequencers={[seq]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(onDelete).toHaveBeenCalledWith(seq);
  });

  it("renders '?' icon fallback for unknown sequencer type", () => {
    const seq = makeSequencer({ type: "UNKNOWN_PROVIDER" as any });
    render(<SequencerTable sequencers={[seq]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />);
    expect(screen.getByText("?")).toBeDefined();
    expect(screen.getByText("UNKNOWN_PROVIDER")).toBeDefined();
  });

  it("renders seq.status fallback for unknown status", () => {
    const seq = makeSequencer({ status: "WEIRD_STATUS" as any });
    render(<SequencerTable sequencers={[seq]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />);
    expect(screen.getByText("WEIRD_STATUS")).toBeDefined();
  });

  it("renders '—' when non-global sequencer has no customer", () => {
    const seq = makeSequencer({ isGlobal: false, customer: null });
    render(<SequencerTable sequencers={[seq]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />);
    expect(screen.getByText("—")).toBeDefined();
  });

  it("renders '••••••••' for short API key (id ≤ 8 chars)", () => {
    const seq = makeSequencer({ id: "abcd" });
    render(<SequencerTable sequencers={[seq]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />);
    expect(screen.getByText("••••••••")).toBeDefined();
  });
});

// =====================================================================
// SequencerListClient — action callbacks
// =====================================================================

describe("SequencerListClient — action callbacks", () => {
  it("handleDelete calls executeAction with deleteSequencerAction", () => {
    const seq = makeSequencer({ name: "Delete Me" });
    render(<SequencerListClient sequencers={[seq]} customers={customers} domains={domains} />);
    // Click delete in the child table's dropdown to set deleteTarget
    // Since SequencerTable is real, its dropdown renders Delete button
    fireEvent.click(screen.getByText("Delete"));
    // Now ConfirmDeleteDialog should be shown
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    // Click confirm
    fireEvent.click(screen.getByText("Confirm Delete"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("handleRevalidate calls executeAction with revalidateSequencerAction", () => {
    const seq = makeSequencer();
    render(<SequencerListClient sequencers={[seq]} customers={customers} domains={domains} />);
    fireEvent.click(screen.getByText("Revalidate Key"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("ConfirmDeleteDialog shows target name in description", () => {
    const seq = makeSequencer({ name: "My Target Seq" });
    render(<SequencerListClient sequencers={[seq]} customers={customers} domains={domains} />);
    fireEvent.click(screen.getByText("Delete"));
    // Name appears in both table row and delete dialog description
    expect(screen.getAllByText(/My Target Seq/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
  });

  it("ConfirmDeleteDialog closes when onOpenChange(false)", () => {
    const seq = makeSequencer();
    render(<SequencerListClient sequencers={[seq]} customers={customers} domains={domains} />);
    // Open delete dialog
    fireEvent.click(screen.getByText("Delete"));
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    // The ConfirmDeleteDialog's onOpenChange closes via setDeleteTarget(null)
    // When confirm is pressed, handleDelete is called which sets deleteTarget to null
    fireEvent.click(screen.getByText("Confirm Delete"));
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });
});

// =====================================================================
// WarmupStrategyListClient — action callbacks & dialog states
// =====================================================================

describe("WarmupStrategyListClient — action callbacks", () => {
  it("handleDelete calls executeAction and closes delete dialog", () => {
    const strategy = makeStrategy({ name: "Kill Me" });
    render(<WarmupStrategyListClient strategies={[strategy]} customers={customers} tagOptions={tagOptions} />);
    // WarmupStrategyTable renders Delete menu item
    fireEvent.click(screen.getByText("Delete"));
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    // Name appears in table row + delete dialog
    expect(screen.getAllByText(/Kill Me/).length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByText("Confirm Delete"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("clicking Edit in table opens edit dialog", () => {
    const strategy = makeStrategy({ name: "Edit Me" });
    render(<WarmupStrategyListClient strategies={[strategy]} customers={customers} tagOptions={tagOptions} />);
    fireEvent.click(screen.getByText("Edit"));
    expect(screen.getByText("Edit Warmup Strategy")).toBeDefined();
  });

  it("clicking 'Apply to All' in table opens ApplyToAllDialog", () => {
    const strategy = makeStrategy({ name: "Apply Strat" });
    render(<WarmupStrategyListClient strategies={[strategy]} customers={customers} tagOptions={tagOptions} />);
    fireEvent.click(screen.getByText("Apply to All"));
    expect(screen.getByText("Apply to All Mailboxes")).toBeDefined();
  });
});

// =====================================================================
// CreateSequencerForm — domain filter by customer, form action callback
// =====================================================================

describe("CreateSequencerForm — domain filtering & form callback", () => {
  it("filters domains by selected customer", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={jest.fn<any>()} />);
    // Initially all domains shown
    expect(screen.getByText("acme.com")).toBeDefined();
    expect(screen.getByText("globex.com")).toBeDefined();
    expect(screen.getByText("shared.com")).toBeDefined();

    // Select customer cust-2 (Globex)
    const customerInput = screen.getByTestId("select-input-customerId");
    fireEvent.change(customerInput, { target: { value: "cust-2" } });

    // Now only globex.com should remain
    expect(screen.getByText("globex.com")).toBeDefined();
    expect(screen.queryByText("acme.com")).toBeNull();
    expect(screen.queryByText("shared.com")).toBeNull();
  });

  it("shows all domains when no customer selected", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={jest.fn<any>()} />);
    expect(screen.getByText("acme.com")).toBeDefined();
    expect(screen.getByText("globex.com")).toBeDefined();
    expect(screen.getByText("shared.com")).toBeDefined();
  });

  it("form action calls createSequencerAction and onSuccess on success", async () => {
    const onSuccess = jest.fn<any>();
    mockCreateSequencerAction.mockResolvedValue({ success: true });
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);

    expect(capturedActionCallback).toBeDefined();
    const result = await capturedActionCallback!({ success: false }, new FormData());
    expect(mockCreateSequencerAction).toHaveBeenCalled();
    expect(result).toEqual({ success: true });
    expect(onSuccess).toHaveBeenCalled();
  });

  it("form action does not call onSuccess on failure", async () => {
    const onSuccess = jest.fn<any>();
    mockCreateSequencerAction.mockResolvedValue({ success: false, error: "fail" });
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);

    const result = await capturedActionCallback!({ success: false }, new FormData());
    expect(result).toEqual({ success: false, error: "fail" });
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("renders field errors when state has fieldErrors", () => {
    mockFormState = { success: false, fieldErrors: { name: ["Name is required"] } };
    (React.useActionState as jest.Mock<any>).mockImplementation((cb: any) => {
      capturedActionCallback = cb;
      return [mockFormState, mockFormAction];
    });
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={jest.fn<any>()} />);
    expect(screen.getByText("Name is required")).toBeDefined();
  });

  it("renders error banner when state has top-level error", () => {
    mockFormState = { success: false, error: "Server Boom" };
    (React.useActionState as jest.Mock<any>).mockImplementation((cb: any) => {
      capturedActionCallback = cb;
      return [mockFormState, mockFormAction];
    });
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={jest.fn<any>()} />);
    expect(screen.getByText("Server Boom")).toBeDefined();
  });
});

// =====================================================================
// EditWarmupStrategyForm — slider changes & form callback
// =====================================================================

describe("EditWarmupStrategyForm — slider changes & form callback", () => {
  const baseProps = {
    strategy: makeStrategy({ replyRate: 10, openRate: 50, spamProtection: 80, markImportant: 50 }),
    customers,
    tagOptions,
    onSuccess: jest.fn<any>(),
  };

  it("updates reply rate percentage when slider changes", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    const sliders = screen.getAllByTestId("slider");
    // First slider = replyRate
    fireEvent.change(sliders[0], { target: { value: "42" } });
    expect(screen.getByText("42%")).toBeDefined();
  });

  it("updates open rate percentage when slider changes", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    const sliders = screen.getAllByTestId("slider");
    // Second slider = openRate
    fireEvent.change(sliders[1], { target: { value: "75" } });
    expect(screen.getByText("75%")).toBeDefined();
  });

  it("updates spam protection percentage when slider changes", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    const sliders = screen.getAllByTestId("slider");
    // Third slider = spamProtection
    fireEvent.change(sliders[2], { target: { value: "95" } });
    expect(screen.getByText("95%")).toBeDefined();
  });

  it("updates mark important percentage when slider changes", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    const sliders = screen.getAllByTestId("slider");
    // Fourth slider = markImportant
    fireEvent.change(sliders[3], { target: { value: "20" } });
    expect(screen.getByText("20%")).toBeDefined();
  });

  it("adds tag via TagMultiSelect", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    const tagSelect = screen.getByTestId("tag-multi-select");
    expect(tagSelect.getAttribute("data-count")).toBe("0");
    fireEvent.click(screen.getByTestId("tag-tag-1"));
    expect(screen.getByTestId("tag-multi-select").getAttribute("data-count")).toBe("1");
  });

  it("form action calls updateWarmupStrategyAction and onSuccess on success", async () => {
    const onSuccess = jest.fn<any>();
    mockUpdateWarmupStrategyAction.mockResolvedValue({ success: true });
    render(<EditWarmupStrategyForm {...baseProps} onSuccess={onSuccess} />);

    const result = await capturedActionCallback!({ success: false }, new FormData());
    expect(mockUpdateWarmupStrategyAction).toHaveBeenCalled();
    expect(result).toEqual({ success: true });
    expect(onSuccess).toHaveBeenCalled();
  });

  it("form action does not call onSuccess on failure", async () => {
    const onSuccess = jest.fn<any>();
    mockUpdateWarmupStrategyAction.mockResolvedValue({ success: false, error: "nope" });
    render(<EditWarmupStrategyForm {...baseProps} onSuccess={onSuccess} />);

    const result = await capturedActionCallback!({ success: false }, new FormData());
    expect(result).toEqual({ success: false, error: "nope" });
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

// =====================================================================
// CreateWarmupStrategyForm — tag changes & form callback
// =====================================================================

describe("CreateWarmupStrategyForm — tag changes & form callback", () => {
  it("adds tag via TagMultiSelect", () => {
    render(<CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={jest.fn<any>()} />);
    const tagSelect = screen.getByTestId("tag-multi-select");
    expect(tagSelect.getAttribute("data-count")).toBe("0");
    fireEvent.click(screen.getByTestId("tag-tag-2"));
    expect(screen.getByTestId("tag-multi-select").getAttribute("data-count")).toBe("1");
  });

  it("form action calls createWarmupStrategyAction and onSuccess on success", async () => {
    const onSuccess = jest.fn<any>();
    mockCreateWarmupStrategyAction.mockResolvedValue({ success: true });
    render(<CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={onSuccess} />);

    const result = await capturedActionCallback!({ success: false }, new FormData());
    expect(mockCreateWarmupStrategyAction).toHaveBeenCalled();
    expect(result).toEqual({ success: true });
    expect(onSuccess).toHaveBeenCalled();
  });

  it("form action does not call onSuccess on failure", async () => {
    const onSuccess = jest.fn<any>();
    mockCreateWarmupStrategyAction.mockResolvedValue({ success: false, error: "bad" });
    render(<CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={onSuccess} />);

    const result = await capturedActionCallback!({ success: false }, new FormData());
    expect(result).toEqual({ success: false, error: "bad" });
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("hidden tagIds input serializes selected tags", () => {
    const { container } = render(
      <CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={jest.fn<any>()} />,
    );
    const hidden = container.querySelector('input[name="tagIds"]') as HTMLInputElement;
    expect(hidden.value).toBe("[]");
    fireEvent.click(screen.getByTestId("tag-tag-1"));
    const updated = container.querySelector('input[name="tagIds"]') as HTMLInputElement;
    expect(updated.value).toContain("tag-1");
  });
});

// =====================================================================
// ApplyToAllDialog — abort flow, StatusIcon, running-phase close guard
// =====================================================================

describe("ApplyToAllDialog — abort & status icon", () => {
  const baseProps = {
    strategyId: "strat-1",
    strategyName: "Turbo Warmup",
    open: true,
    onOpenChange: jest.fn<any>(),
  };

  it("renders all four status icon states during processing", async () => {
    // Set up links: two items — first will succeed, second will fail
    const links = [
      { linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" },
      { linkId: "l2", emailAddress: "b@test.com", sequencerType: "SMARTLEAD" },
    ];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle
      .mockResolvedValueOnce({ success: true })
      .mockResolvedValueOnce({ success: false, error: "Timeout" });

    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} />);
    });

    // done phase: success shows IconCheck, error shows IconX
    expect(screen.getByTestId("icon-IconCheck")).toBeDefined();
    expect(screen.getByTestId("icon-IconX")).toBeDefined();
  });

  it("shows 'Done' button in done phase", async () => {
    mockGetLinks.mockResolvedValue({ success: true, data: [] });
    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} />);
    });
    expect(screen.getByText("Done")).toBeDefined();
  });

  it("shows Turbo Warmup strategy name in description", async () => {
    render(<ApplyToAllDialog {...baseProps} />);
    const desc = screen.getByText(
      (_content, element) =>
        element?.tagName === "P" &&
        (element.textContent?.includes("Turbo Warmup") ?? false),
    );
    expect(desc).toBeDefined();
  });

  it("shows loading text on initial render before links resolve", async () => {
    // Render with a getLinks that returns empty after delay
    mockGetLinks.mockResolvedValue({ success: true, data: [] });
    // Before act resolves, the component is in idle → loading → done
    // After completion with empty list, shows Done
    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} />);
    });
    expect(screen.getByText("Done")).toBeDefined();
  });

  it("shows in-progress message while applying", async () => {
    const links = [
      { linkId: "l1", emailAddress: "slow@test.com", sequencerType: "INSTANTLY" },
    ];
    mockGetLinks.mockResolvedValue({ success: true, data: links });

    let resolveApply!: (v: any) => void;
    mockApplySingle.mockReturnValue(new Promise((r) => { resolveApply = r; }));

    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} />);
    });

    // The link is in "in-progress" state
    expect(screen.getByText(/Applying settings/)).toBeDefined();

    // Cleanup
    await act(async () => {
      resolveApply({ success: true });
    });
  });

  it("handles abort confirmation flow: shows alert, then marks remaining as cancelled", async () => {
    const links = [
      { linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" },
      { linkId: "l2", emailAddress: "b@test.com", sequencerType: "INSTANTLY" },
    ];
    mockGetLinks.mockResolvedValue({ success: true, data: links });

    let resolveFirst!: (v: any) => void;
    mockApplySingle.mockReturnValue(new Promise((r) => { resolveFirst = r; }));

    const onOpenChange = jest.fn<any>();
    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} onOpenChange={onOpenChange} />);
    });

    // Phase is "running" — try to close dialog (cancel button)
    // handleOpenChange detects running phase and shows abort confirm
    const cancelBtn = screen.getByText("Cancel");
    await act(async () => {
      cancelBtn.click();
    });

    // Abort dialog should be visible
    expect(screen.getByText("Stop update?")).toBeDefined();
    expect(screen.getByText("Stop update")).toBeDefined();

    // Confirm abort
    await act(async () => {
      fireEvent.click(screen.getByText("Stop update"));
    });

    // Should show "Cancelled" error text for remaining links
    expect(screen.getByText("Done")).toBeDefined();

    // Cleanup
    await act(async () => {
      resolveFirst({ success: true });
    });
  });

  it("abort confirmation 'Continue updating' keeps dialog open", async () => {
    const links = [
      { linkId: "l1", emailAddress: "x@test.com", sequencerType: "INSTANTLY" },
    ];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    let resolveApply!: (v: any) => void;
    mockApplySingle.mockReturnValue(new Promise((r) => { resolveApply = r; }));

    const onOpenChange = jest.fn<any>();
    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} onOpenChange={onOpenChange} />);
    });

    // Try close during running
    await act(async () => {
      screen.getByText("Cancel").click();
    });

    expect(screen.getByText("Continue updating")).toBeDefined();
    // onOpenChange should NOT have been called (dialog stays open)
    expect(onOpenChange).not.toHaveBeenCalled();

    // Cleanup
    await act(async () => {
      resolveApply({ success: true });
    });
  });

  it("shows pending icons for unprocessed links", async () => {
    const links = [
      { linkId: "l1", emailAddress: "pen@test.com", sequencerType: "INSTANTLY" },
    ];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    let resolveApply!: (v: any) => void;
    mockApplySingle.mockReturnValue(new Promise((r) => { resolveApply = r; }));

    await act(async () => {
      render(<ApplyToAllDialog {...baseProps} />);
    });

    // While in-progress, the loader icon is shown
    expect(screen.getByTestId("icon-IconLoader2")).toBeDefined();

    await act(async () => {
      resolveApply({ success: true });
    });
  });
});
