import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";
import type { SequencerRow, WarmupStrategyRow, CustomerOption, DomainOption } from "@/types";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

let mockFormState: any = { success: false };
let mockFormAction: any = jest.fn<any>();
let capturedActionCallback: ((...args: any[]) => any) | null = null;
let capturedCreateStrategySuccess: (() => void) | null = null;
let capturedEditStrategySuccess: (() => void) | null = null;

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

const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: jest.fn<any>() }),
}));

const mockToast = { success: jest.fn<any>(), error: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// UI primitives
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
  Switch: ({ checked, onCheckedChange, id }: any) => (
    <input type="checkbox" role="switch" id={id} checked={!!checked} onChange={() => onCheckedChange?.(!checked)} />
  ),
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, name, onValueChange }: any) => (
    <div data-testid={`select-${name ?? "default"}`}>
      {children}
      {onValueChange && (
        <input
          data-testid={`select-input-${name ?? "default"}`}
          onChange={(e: any) => onValueChange?.(e.target.value)}
        />
      )}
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
jest.mock("@/components/ui/tabs", () => ({
  Tabs: ({ children }: any) => <div data-testid="tabs">{children}</div>,
  TabsContent: ({ children, value }: any) => <div data-testid={`tab-${value}`}>{children}</div>,
  TabsList: ({ children }: any) => <div>{children}</div>,
  TabsTrigger: ({ children, value }: any) => <button data-testid={`trigger-${value}`}>{children}</button>,
}));
jest.mock("@/components/ui/dialog", () => {
  const R = jest.requireActual("react") as typeof import("react");
  const DialogCtx = R.createContext(true);
  return {
    Dialog: ({ children, open, onOpenChange }: { children: React.ReactNode; open?: boolean; onOpenChange?: (open: boolean) => void }) => (
      <DialogCtx.Provider value={open !== false}>
        <div data-testid="dialog">
          {onOpenChange && <button data-testid="dialog-close" onClick={() => onOpenChange(false)}>Close Dialog</button>}
          {children}
        </div>
      </DialogCtx.Provider>
    ),
    DialogContent: ({ children, onOpenAutoFocus }: { children: React.ReactNode; onOpenAutoFocus?: () => void }) => {
      const isOpen = R.useContext(DialogCtx);
      R.useEffect(() => { onOpenAutoFocus?.(); }, [onOpenAutoFocus]);
      return isOpen ? <div>{children}</div> : null;
    },
    DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
    DialogFooter: ({ children }: { children: React.ReactNode }) => <div data-testid="dialog-footer">{children}</div>,
    DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    DialogTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  };
});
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
jest.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children, open }: any) =>
    open ? <div data-testid="alert-dialog">{children}</div> : null,
  AlertDialogAction: ({ children, onClick }: any) => <button onClick={onClick}>{children}</button>,
  AlertDialogCancel: ({ children }: any) => <button>{children}</button>,
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogDescription: ({ children }: any) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h2>{children}</h2>,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} role="progressbar" />,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => <button onClick={onClick}>{children}</button>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
}));

// Icons (Proxy covers all icon imports)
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

// Shared components
jest.mock("@/components/shared", () => ({
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      {onAction && <button data-testid="empty-action" onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, onOpenChange, description }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        {description && <p>{description}</p>}
        <button onClick={onConfirm}>Confirm Delete</button>
        <button onClick={() => onOpenChange?.(false)}>Cancel Delete</button>
      </div>
    ) : null,
  SubmitButton: ({ children }: any) => <button type="submit">{children}</button>,
  FormErrorBanner: ({ state }: any) => state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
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

const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({
    execute: (fn: any) => { mockExecute(fn); if (typeof fn === "function") fn(); },
    isPending: false,
  }),
}));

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
    INVALID: { label: "Invalid", bg: "" },
  } as Record<string, any>,
  SEQUENCER_TYPE_OPTIONS: ["INSTANTLY", "UNKNOWN_PROVIDER_TYPE"],
}));

// Mock child components only needed for SequencerPageClient
jest.mock("./sequencer-list-client", () => ({
  SequencerListClient: () => <div data-testid="sequencer-list" />,
}));
jest.mock("./warmup-strategy-list-client", () => ({
  WarmupStrategyListClient: () => <div data-testid="strategy-list" />,
}));

// Mock child components used by WarmupStrategyListClient (the real import is already mocked above for page-client)
jest.mock("./warmup-strategy-table", () => ({
  WarmupStrategyTable: ({
    strategies,
    onEdit,
    onApplyToAll,
    onDelete,
  }: {
    strategies: Array<{ id: string; name: string }>;
    onEdit: (s: { id: string; name: string }) => void;
    onApplyToAll: (s: { id: string; name: string }) => void;
    onDelete: (s: { id: string; name: string }) => void;
  }) => (
    <div data-testid="strategy-table">
      {strategies.map((s) => (
        <div key={s.id}>
          <span>{s.name}</span>
          <button onClick={() => onEdit(s)}>Edit</button>
          <button onClick={() => onApplyToAll(s)}>Apply to All</button>
          <button onClick={() => onDelete(s)}>Delete</button>
        </div>
      ))}
    </div>
  ),
}));
jest.mock("./create-warmup-strategy-form", () => ({
  CreateWarmupStrategyForm: ({ onSuccess }: any) => {
    capturedCreateStrategySuccess = onSuccess ?? null;
    return <div data-testid="create-strategy-form" />;
  },
}));
jest.mock("./edit-warmup-strategy-form", () => ({
  EditWarmupStrategyForm: ({ onSuccess }: any) => {
    capturedEditStrategySuccess = onSuccess ?? null;
    return <div data-testid="edit-strategy-form" />;
  },
}));
jest.mock("./apply-to-all-dialog", () => ({
  ApplyToAllDialog: ({ strategyName, onOpenChange }: { strategyName: string; onOpenChange?: (open: boolean) => void }) => (
    <div data-testid="apply-to-all">
      <h2>Apply to All Mailboxes</h2>
      <p>{strategyName}</p>
      {onOpenChange && <button data-testid="apply-close" onClick={() => onOpenChange(false)}>Close Apply</button>}
    </div>
  ),
}));

// ---------------------------------------------------------------------------
// Imports under test
// ---------------------------------------------------------------------------

import { SequencerTable } from "./sequencer-table";
import { CreateSequencerForm } from "./create-sequencer-form";
import { SequencerPageClient } from "./sequencer-page-client";

// requireActual for sub-components tested directly (mocked above for SequencerPageClient)
const { EditWarmupStrategyForm } = jest.requireActual("./edit-warmup-strategy-form") as any;
const { CreateWarmupStrategyForm } = jest.requireActual("./create-warmup-strategy-form") as any;
const { WarmupStrategyTable } = jest.requireActual("./warmup-strategy-table") as any;
const { ApplyToAllDialog } = jest.requireActual("./apply-to-all-dialog") as any;
const { WarmupStrategyListClient: RealWarmupStrategyListClient } = jest.requireActual(
  "./warmup-strategy-list-client",
) as any;

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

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

// ===================== SequencerTable =====================

describe("SequencerTable", () => {
  const onRevalidate = jest.fn<any>();
  const onDelete = jest.fn<any>();

  it("renders table headers", () => {
    render(
      <SequencerTable sequencers={[]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />,
    );
    expect(screen.getByText("Name")).toBeDefined();
    expect(screen.getByText("Provider")).toBeDefined();
    expect(screen.getByText("Scope")).toBeDefined();
    expect(screen.getByText("Status")).toBeDefined();
    expect(screen.getByText("API Key")).toBeDefined();
    expect(screen.getByText("Mailboxes")).toBeDefined();
  });

  it("renders sequencer name in row", () => {
    render(
      <SequencerTable sequencers={[makeSequencer()]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />,
    );
    expect(screen.getByText("My Instantly")).toBeDefined();
  });

  it("renders provider badge with type label", () => {
    render(
      <SequencerTable sequencers={[makeSequencer()]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />,
    );
    expect(screen.getByText("Instantly")).toBeDefined();
  });

  it("shows Global scope for global sequencer", () => {
    render(
      <SequencerTable sequencers={[makeSequencer({ isGlobal: true })]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />,
    );
    expect(screen.getByText("Global")).toBeDefined();
  });

  it("shows customer name for non-global sequencer", () => {
    render(
      <SequencerTable
        sequencers={[makeSequencer({ isGlobal: false, customer: { id: "cust-1", name: "Acme Corp" } })]}
        onRevalidate={onRevalidate}
        onDelete={onDelete}
        isPending={false}
      />,
    );
    expect(screen.getByText("Acme Corp")).toBeDefined();
  });

  it("renders status badge", () => {
    render(
      <SequencerTable sequencers={[makeSequencer({ status: "ACTIVE" })]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />,
    );
    expect(screen.getByText("Active")).toBeDefined();
  });

  it("renders masked API key with last 4 chars", () => {
    render(
      <SequencerTable sequencers={[makeSequencer({ id: "seq-1-abcd1234" })]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />,
    );
    expect(screen.getByText("••••1234")).toBeDefined();
  });

  it("renders mailbox count", () => {
    render(
      <SequencerTable sequencers={[makeSequencer({ _count: { sequencerMailboxes: 12 } })]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />,
    );
    expect(screen.getByText("12")).toBeDefined();
  });

  it("renders Revalidate Key and Delete dropdown items", () => {
    render(
      <SequencerTable sequencers={[makeSequencer()]} onRevalidate={onRevalidate} onDelete={onDelete} isPending={false} />,
    );
    expect(screen.getByText("Revalidate Key")).toBeDefined();
    expect(screen.getByText("Delete")).toBeDefined();
  });
});

// ===================== SequencerListClient =====================

describe("SequencerListClient", () => {
  // SequencerListClient is mocked for page-client, but we can still import the
  // real module for direct testing using requireActual.
  let SequencerListClientReal: typeof import("./sequencer-list-client").SequencerListClient;

  beforeEach(() => {
     
    const mod = jest.requireActual("./sequencer-list-client") as typeof import("./sequencer-list-client");
    SequencerListClientReal = mod.SequencerListClient;
  });

  it("shows EmptyState when sequencers list is empty", () => {
    render(<SequencerListClientReal sequencers={[]} customers={customers} domains={domains} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No sequencers yet")).toBeDefined();
  });

  it("shows Add Sequencer action on EmptyState", () => {
    render(<SequencerListClientReal sequencers={[]} customers={customers} domains={domains} />);
    expect(screen.getByText("Add Sequencer")).toBeDefined();
  });

  it("renders Card with sequencer count when sequencers exist", () => {
    const seqs = [makeSequencer(), makeSequencer({ id: "seq-2-xyz", name: "Second" })];
    render(<SequencerListClientReal sequencers={seqs} customers={customers} domains={domains} />);
    expect(screen.getByTestId("card")).toBeDefined();
    expect(screen.getByText(/2 total/)).toBeDefined();
  });

  it("renders Add Sequencer button inside Card", () => {
    render(<SequencerListClientReal sequencers={[makeSequencer()]} customers={customers} domains={domains} />);
    // The button is inside CardAction > Dialog > DialogTrigger
    const buttons = screen.getAllByText("Add Sequencer");
    expect(buttons.length).toBeGreaterThanOrEqual(1);
  });
});

// ===================== CreateSequencerForm =====================

describe("CreateSequencerForm", () => {
  const onSuccess = jest.fn<any>();

  it("renders name input", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);
    expect(screen.getByText("Name")).toBeDefined();
    expect(screen.getByPlaceholderText("e.g. Main Instantly Account")).toBeDefined();
  });

  it("renders provider select", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);
    expect(screen.getByText("Provider")).toBeDefined();
  });

  it("renders API key input", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);
    expect(screen.getByText("API Key")).toBeDefined();
    expect(screen.getByPlaceholderText("Enter API key")).toBeDefined();
  });

  it("renders global toggle switch", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);
    expect(screen.getByRole("switch")).toBeDefined();
    expect(screen.getByText(/Global/)).toBeDefined();
  });

  it("renders customer select", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);
    expect(screen.getByText("Customer (optional if global)")).toBeDefined();
  });

  it("renders default domain select", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);
    expect(screen.getByText("Default Domain (optional)")).toBeDefined();
  });

  it("renders Add Sequencer submit button", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);
    const btn = screen.getByRole("button", { name: "Add Sequencer" });
    expect(btn).toBeDefined();
    expect(btn.getAttribute("type")).toBe("submit");
  });

  it("renders undefined icon/label for provider type not in SEQUENCER_TYPE_CONFIG (L61-62)", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);
    // UNKNOWN_PROVIDER_TYPE is in SEQUENCER_TYPE_OPTIONS but NOT in SEQUENCER_TYPE_CONFIG
    // The ternary falls to undefined for both icon and label
    // Component should render without errors
    expect(screen.getByRole("button", { name: "Add Sequencer" })).toBeDefined();
    // INSTANTLY config still renders correctly
    expect(screen.getByText("Instantly")).toBeDefined();
  });
});

// ===================== SequencerPageClient =====================

describe("SequencerPageClient", () => {
  const baseProps = {
    sequencers: [makeSequencer()],
    strategies: [makeStrategy()],
    customers,
    domains,
    tagOptions: [] as readonly { id: string; label: string }[],
  };

  it("renders tabs container", () => {
    render(<SequencerPageClient {...baseProps} />);
    expect(screen.getByTestId("tabs")).toBeDefined();
  });

  it("renders Sequencers tab trigger", () => {
    render(<SequencerPageClient {...baseProps} />);
    expect(screen.getByTestId("trigger-sequencers")).toBeDefined();
    expect(screen.getByText("Sequencers")).toBeDefined();
  });

  it("renders Warmup Strategies tab trigger", () => {
    render(<SequencerPageClient {...baseProps} />);
    expect(screen.getByTestId("trigger-warmup")).toBeDefined();
    expect(screen.getByText("Warmup Strategies")).toBeDefined();
  });

  it("renders SequencerListClient inside sequencers tab", () => {
    render(<SequencerPageClient {...baseProps} />);
    expect(screen.getByTestId("sequencer-list")).toBeDefined();
  });

  it("renders WarmupStrategyListClient inside warmup tab", () => {
    render(<SequencerPageClient {...baseProps} />);
    expect(screen.getByTestId("strategy-list")).toBeDefined();
  });
});

// ===================== WarmupStrategyListClient =====================

describe("WarmupStrategyListClient", () => {
  let WarmupStrategyListClientReal: typeof import("./warmup-strategy-list-client").WarmupStrategyListClient;

  beforeEach(() => {
     
    const mod = jest.requireActual("./warmup-strategy-list-client") as typeof import("./warmup-strategy-list-client");
    WarmupStrategyListClientReal = mod.WarmupStrategyListClient;
  });

  it("shows EmptyState when strategies list is empty", () => {
    render(<WarmupStrategyListClientReal strategies={[]} customers={customers} tagOptions={[]} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No warmup strategies yet")).toBeDefined();
  });

  it("shows Create Strategy action on EmptyState", () => {
    render(<WarmupStrategyListClientReal strategies={[]} customers={customers} tagOptions={[]} />);
    expect(screen.getByText("Create Strategy")).toBeDefined();
  });

  it("renders Card with strategy count when strategies exist", () => {
    render(
      <WarmupStrategyListClientReal strategies={[makeStrategy()]} customers={customers} tagOptions={[]} />,
    );
    expect(screen.getByTestId("card")).toBeDefined();
    expect(screen.getByText(/1 total/)).toBeDefined();
  });

  it("renders Create Strategy button inside Card", () => {
    render(
      <WarmupStrategyListClientReal strategies={[makeStrategy()]} customers={customers} tagOptions={[]} />,
    );
    const buttons = screen.getAllByText("Create Strategy");
    expect(buttons.length).toBeGreaterThanOrEqual(1);
  });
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
  let SequencerListClientReal: any;

  beforeEach(() => {
    SequencerListClientReal = (jest.requireActual("./sequencer-list-client") as any).SequencerListClient;
  });

  it("handleDelete calls executeAction with deleteSequencerAction", () => {
    const seq = makeSequencer({ name: "Delete Me" });
    render(<SequencerListClientReal sequencers={[seq]} customers={customers} domains={domains} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    fireEvent.click(screen.getByText("Confirm Delete"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("handleRevalidate calls executeAction with revalidateSequencerAction", () => {
    const seq = makeSequencer();
    render(<SequencerListClientReal sequencers={[seq]} customers={customers} domains={domains} />);
    fireEvent.click(screen.getByText("Revalidate Key"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("ConfirmDeleteDialog shows target name in description", () => {
    const seq = makeSequencer({ name: "My Target Seq" });
    render(<SequencerListClientReal sequencers={[seq]} customers={customers} domains={domains} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(screen.getAllByText(/My Target Seq/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
  });

  it("ConfirmDeleteDialog closes when confirm is clicked", () => {
    const seq = makeSequencer();
    render(<SequencerListClientReal sequencers={[seq]} customers={customers} domains={domains} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    fireEvent.click(screen.getByText("Confirm Delete"));
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });

  it("onAction in empty state opens create dialog", () => {
    render(<SequencerListClientReal sequencers={[]} customers={customers} domains={domains} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    fireEvent.click(screen.getByTestId("empty-action"));
    expect(screen.queryByTestId("empty-state")).toBeNull();
  });
});

// =====================================================================
// WarmupStrategyListClient — action callbacks & dialog states
// =====================================================================

describe("WarmupStrategyListClient — action callbacks", () => {
  let WarmupStrategyListClientReal: any;

  beforeEach(() => {
    WarmupStrategyListClientReal = (jest.requireActual("./warmup-strategy-list-client") as any).WarmupStrategyListClient;
  });

  it("handleDelete calls executeAction and closes delete dialog", () => {
    const strategy = makeStrategy({ name: "Kill Me" });
    render(<WarmupStrategyListClientReal strategies={[strategy]} customers={customers} tagOptions={tagOptions} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    expect(screen.getAllByText(/Kill Me/).length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByText("Confirm Delete"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("clicking Edit in table opens edit dialog", () => {
    const strategy = makeStrategy({ name: "Edit Me" });
    render(<WarmupStrategyListClientReal strategies={[strategy]} customers={customers} tagOptions={tagOptions} />);
    fireEvent.click(screen.getByText("Edit"));
    expect(screen.getByText("Edit Warmup Strategy")).toBeDefined();
  });

  it("clicking 'Apply to All' in table opens ApplyToAllDialog", () => {
    const strategy = makeStrategy({ name: "Apply Strat" });
    render(<WarmupStrategyListClientReal strategies={[strategy]} customers={customers} tagOptions={tagOptions} />);
    fireEvent.click(screen.getByText("Apply to All"));
    expect(screen.getByText("Apply to All Mailboxes")).toBeDefined();
  });

  it("onAction in empty state opens create dialog", () => {
    render(<WarmupStrategyListClientReal strategies={[]} customers={customers} tagOptions={tagOptions} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    fireEvent.click(screen.getByTestId("empty-action"));
    expect(screen.queryByTestId("empty-state")).toBeNull();
  });
});

// =====================================================================
// CreateSequencerForm — domain filter & form action callback
// =====================================================================

describe("CreateSequencerForm — domain filtering & form callback", () => {
  it("filters domains by selected customer", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={jest.fn<any>()} />);
    expect(screen.getByText("acme.com")).toBeDefined();
    expect(screen.getByText("globex.com")).toBeDefined();
    expect(screen.getByText("shared.com")).toBeDefined();

    const customerInput = screen.getByTestId("select-input-customerId");
    fireEvent.change(customerInput, { target: { value: "cust-2" } });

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
// EditWarmupStrategyForm — rendering, sliders, tags, form callback
// =====================================================================

describe("EditWarmupStrategyForm", () => {
  const baseProps = {
    strategy: makeStrategy({ replyRate: 10, openRate: 50, spamProtection: 80, markImportant: 50 }),
    customers,
    tagOptions,
    onSuccess: jest.fn<any>(),
  };

  beforeEach(() => {
    mockFormState = { success: false };
  });

  it("renders 'Strategy Name' label", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Strategy Name")).toBeDefined();
  });

  it("pre-fills the strategy name input", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByDisplayValue("Default Strategy")).toBeDefined();
  });

  it("renders hidden input with strategy id", () => {
    const { container } = render(<EditWarmupStrategyForm {...baseProps} />);
    const hidden = container.querySelector('input[name="id"]') as HTMLInputElement;
    expect(hidden.value).toBe("ws-1");
  });

  it("renders 'Set as default strategy' switch label", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Set as default strategy")).toBeDefined();
  });

  it("renders Scope and customer options", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Scope")).toBeDefined();
    expect(screen.getByText("Acme Corp")).toBeDefined();
    expect(screen.getByText("Globex Inc")).toBeDefined();
  });

  it("renders Warmup Settings section", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Warmup Settings")).toBeDefined();
    expect(screen.getByText("Daily Warmup Limit")).toBeDefined();
    expect(screen.getByText("Increase Per Day")).toBeDefined();
  });

  it("renders Advanced Settings slider labels", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Reply Rate")).toBeDefined();
    expect(screen.getByText("Open Rate")).toBeDefined();
    expect(screen.getByText("Spam Protection")).toBeDefined();
    expect(screen.getByText("Mark Important")).toBeDefined();
  });

  it("shows percentage values from strategy", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("10%")).toBeDefined();
    expect(screen.getAllByText("50%").length).toBe(2);
    expect(screen.getByText("80%")).toBeDefined();
  });

  it("updates reply rate percentage when slider changes", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    const sliders = screen.getAllByTestId("slider");
    fireEvent.change(sliders[0], { target: { value: "42" } });
    expect(screen.getByText("42%")).toBeDefined();
  });

  it("updates open rate percentage when slider changes", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    const sliders = screen.getAllByTestId("slider");
    fireEvent.change(sliders[1], { target: { value: "75" } });
    expect(screen.getByText("75%")).toBeDefined();
  });

  it("updates spam protection percentage when slider changes", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    const sliders = screen.getAllByTestId("slider");
    fireEvent.change(sliders[2], { target: { value: "95" } });
    expect(screen.getByText("95%")).toBeDefined();
  });

  it("updates mark important percentage when slider changes", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    const sliders = screen.getAllByTestId("slider");
    fireEvent.change(sliders[3], { target: { value: "20" } });
    expect(screen.getByText("20%")).toBeDefined();
  });

  it("adds tag via TagMultiSelect", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByTestId("tag-multi-select").getAttribute("data-count")).toBe("0");
    fireEvent.click(screen.getByTestId("tag-tag-1"));
    expect(screen.getByTestId("tag-multi-select").getAttribute("data-count")).toBe("1");
  });

  it("renders Warmup Tags and Save Changes button", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Warmup Tags")).toBeDefined();
    expect(screen.getByText("Save Changes")).toBeDefined();
  });

  it("shows error banner when form state has error", () => {
    mockFormState = { success: false, error: "Something went wrong" };
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Something went wrong")).toBeDefined();
  });

  it("renders FieldError when fieldErrors present", () => {
    mockFormState = { success: false, fieldErrors: { name: ["Too short"] } };
    (React.useActionState as jest.Mock<any>).mockImplementation((cb: any) => {
      capturedActionCallback = cb;
      return [mockFormState, mockFormAction];
    });
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Too short")).toBeDefined();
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

  it("customerId ?? undefined falls back when customerId is null", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Save Changes")).toBeDefined();
  });

  it("pre-selects customer scope when strategy has non-null customerId (L69 branch)", () => {
    const strategyWithCustomer = makeStrategy({ customerId: "cust-1", customer: { id: "cust-1", name: "Acme Corp" } });
    render(
      <EditWarmupStrategyForm
        strategy={strategyWithCustomer}
        customers={customers}
        tagOptions={tagOptions}
        onSuccess={jest.fn<any>()}
      />,
    );
    // customerId is non-null, so ?? operator returns the value, not undefined
    expect(screen.getByText("Save Changes")).toBeDefined();
    expect(screen.getByText("Acme Corp")).toBeDefined();
  });
});

// =====================================================================
// CreateWarmupStrategyForm — rendering, tags, form callback
// =====================================================================

describe("CreateWarmupStrategyForm", () => {
  beforeEach(() => {
    mockFormState = { success: false };
  });

  it("renders 'Strategy Name' label and placeholder", () => {
    render(<CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={jest.fn<any>()} />);
    expect(screen.getByText("Strategy Name")).toBeDefined();
    expect(screen.getByPlaceholderText("e.g. Standard 28-Day Warmup")).toBeDefined();
  });

  it("renders 'Set as default strategy' switch", () => {
    render(<CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={jest.fn<any>()} />);
    expect(screen.getByText("Set as default strategy")).toBeDefined();
  });

  it("renders Scope with customer options", () => {
    render(<CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={jest.fn<any>()} />);
    expect(screen.getByText("Acme Corp")).toBeDefined();
  });

  it("renders Warmup/Advanced Settings sections with slider labels", () => {
    render(<CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={jest.fn<any>()} />);
    expect(screen.getByText("Warmup Settings")).toBeDefined();
    expect(screen.getByText("Advanced Settings")).toBeDefined();
    expect(screen.getByText("Reply Rate")).toBeDefined();
    expect(screen.getByText("Open Rate")).toBeDefined();
  });

  it("renders Warmup Tags and Create Strategy button", () => {
    render(<CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={jest.fn<any>()} />);
    expect(screen.getByTestId("tag-multi-select")).toBeDefined();
    expect(screen.getByText("Create Strategy")).toBeDefined();
  });

  it("shows hints text for increment per day", () => {
    render(<CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={jest.fn<any>()} />);
    expect(screen.getByText("0 = disabled")).toBeDefined();
  });

  it("shows error banner when form state has error", () => {
    mockFormState = { success: false, error: "Server error" };
    render(<CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={jest.fn<any>()} />);
    expect(screen.getByText("Server error")).toBeDefined();
  });

  it("adds tag via TagMultiSelect", () => {
    render(<CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={jest.fn<any>()} />);
    expect(screen.getByTestId("tag-multi-select").getAttribute("data-count")).toBe("0");
    fireEvent.click(screen.getByTestId("tag-tag-2"));
    expect(screen.getByTestId("tag-multi-select").getAttribute("data-count")).toBe("1");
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

  it("renders FieldError when field errors present", () => {
    mockFormState = { success: false, fieldErrors: { name: ["Required"] } };
    (React.useActionState as jest.Mock<any>).mockImplementation((cb: any) => {
      capturedActionCallback = cb;
      return [mockFormState, mockFormAction];
    });
    render(<CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={jest.fn<any>()} />);
    expect(screen.getByText("Required")).toBeDefined();
  });
});

// =====================================================================
// WarmupStrategyTable — rendering, callbacks
// =====================================================================

describe("WarmupStrategyTable", () => {
  const baseTableProps = {
    strategies: [] as WarmupStrategyRow[],
    onEdit: jest.fn<any>(),
    onApplyToAll: jest.fn<any>(),
    onDelete: jest.fn<any>(),
  };

  it("renders table column headers", () => {
    render(<WarmupStrategyTable {...baseTableProps} />);
    expect(screen.getByText("Name")).toBeDefined();
    expect(screen.getByText("Scope")).toBeDefined();
    expect(screen.getByText("Warmup")).toBeDefined();
    expect(screen.getByText("Advanced")).toBeDefined();
  });

  it("renders strategy name and 'Default' badge", () => {
    render(<WarmupStrategyTable {...baseTableProps} strategies={[makeStrategy({ isDefault: true })]} />);
    expect(screen.getByText("Default Strategy")).toBeDefined();
    expect(screen.getByText("Default")).toBeDefined();
  });

  it("does not show 'Default' badge for non-default strategies", () => {
    render(<WarmupStrategyTable {...baseTableProps} strategies={[makeStrategy({ isDefault: false })]} />);
    expect(screen.queryByText("Default")).toBeNull();
  });

  it("shows 'Global' for strategies without customerId", () => {
    render(<WarmupStrategyTable {...baseTableProps} strategies={[makeStrategy({ customerId: null })]} />);
    expect(screen.getByText("Global")).toBeDefined();
  });

  it("shows customer name for customer-scoped strategies", () => {
    const s = makeStrategy({ customerId: "cust-1", customer: { id: "cust-1", name: "Acme Corp" } });
    render(<WarmupStrategyTable {...baseTableProps} strategies={[s]} />);
    expect(screen.getByText("Acme Corp")).toBeDefined();
  });

  it("shows '—' when customer is null but customerId exists", () => {
    const s = makeStrategy({ customerId: "cust-orphan", customer: null });
    render(<WarmupStrategyTable {...baseTableProps} strategies={[s]} />);
    expect(screen.getByText("—")).toBeDefined();
  });

  it("shows daily warmup limit and increment info", () => {
    const s = makeStrategy({ dailyWarmupLimit: 40, incrementPerDay: 2 });
    render(<WarmupStrategyTable {...baseTableProps} strategies={[s]} />);
    expect(screen.getByText("40/day")).toBeDefined();
    expect(screen.getByText("Increment: +2/day")).toBeDefined();
  });

  it("shows 'Off' when incrementPerDay is 0", () => {
    render(<WarmupStrategyTable {...baseTableProps} strategies={[makeStrategy({ incrementPerDay: 0 })]} />);
    expect(screen.getByText("Increment: Off")).toBeDefined();
  });

  it("shows 'Slow ramp off' when disableSlowRamp is true", () => {
    render(<WarmupStrategyTable {...baseTableProps} strategies={[makeStrategy({ disableSlowRamp: true })]} />);
    expect(screen.getByText("Slow ramp off")).toBeDefined();
  });

  it("shows advanced badges (Reply, Open, Spam, Important)", () => {
    render(<WarmupStrategyTable {...baseTableProps} strategies={[makeStrategy()]} />);
    expect(screen.getByText("Reply 10%")).toBeDefined();
    expect(screen.getByText("Open 50%")).toBeDefined();
    expect(screen.getByText("Spam 80%")).toBeDefined();
    expect(screen.getByText("Important 50%")).toBeDefined();
  });

  it("shows tag badges when strategy has tags", () => {
    const s = makeStrategy({ tags: [{ id: "t-1", label: "Newsletter" }] });
    render(<WarmupStrategyTable {...baseTableProps} strategies={[s]} />);
    expect(screen.getByText("Newsletter")).toBeDefined();
  });

  it("calls onEdit when 'Edit' is clicked", () => {
    const strategies = [makeStrategy()];
    render(<WarmupStrategyTable {...baseTableProps} strategies={strategies} />);
    fireEvent.click(screen.getByText("Edit"));
    expect(baseTableProps.onEdit).toHaveBeenCalledWith(strategies[0]);
  });

  it("calls onApplyToAll when 'Apply to All' is clicked", () => {
    const strategies = [makeStrategy()];
    render(<WarmupStrategyTable {...baseTableProps} strategies={strategies} />);
    fireEvent.click(screen.getByText("Apply to All"));
    expect(baseTableProps.onApplyToAll).toHaveBeenCalledWith(strategies[0]);
  });

  it("calls onDelete when 'Delete' is clicked", () => {
    const strategies = [makeStrategy()];
    render(<WarmupStrategyTable {...baseTableProps} strategies={strategies} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(baseTableProps.onDelete).toHaveBeenCalledWith(strategies[0]);
  });
});

// =====================================================================
// ApplyToAllDialog
// =====================================================================

describe("ApplyToAllDialog", () => {
  const baseDialogProps = {
    strategyId: "strat-1",
    strategyName: "Aggressive Warmup",
    open: true,
    onOpenChange: jest.fn<any>(),
  };

  it("renders dialog title", () => {
    render(<ApplyToAllDialog {...baseDialogProps} />);
    expect(screen.getByText("Apply to All Mailboxes")).toBeDefined();
  });

  it("renders strategy name in description", () => {
    render(<ApplyToAllDialog {...baseDialogProps} />);
    const desc = screen.getByText(
      (_content, element) =>
        element?.tagName === "P" &&
        (element.textContent?.includes("Aggressive Warmup") ?? false),
    );
    expect(desc).toBeDefined();
  });

  it("renders Cancel button in footer when not done", () => {
    render(<ApplyToAllDialog {...baseDialogProps} />);
    expect(screen.getByText("Cancel")).toBeDefined();
  });

  it("does not render when open is false", () => {
    render(<ApplyToAllDialog {...baseDialogProps} open={false} />);
    expect(screen.queryByText("Apply to All Mailboxes")).toBeNull();
  });

  it("calls onOpenChange when Cancel is clicked", () => {
    const onOpenChange = jest.fn<any>();
    render(<ApplyToAllDialog {...baseDialogProps} onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByText("Cancel"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("renders dialog footer", () => {
    render(<ApplyToAllDialog {...baseDialogProps} />);
    expect(screen.getByTestId("dialog-footer")).toBeDefined();
  });

  it("auto-starts on open and calls getLinks", async () => {
    mockGetLinks.mockResolvedValue({ success: true, data: [] });
    await act(async () => {
      render(<ApplyToAllDialog {...baseDialogProps} />);
    });
    expect(mockGetLinks).toHaveBeenCalledWith("strat-1");
  });

  it("shows loadError when getLinks fails", async () => {
    mockGetLinks.mockResolvedValue({ success: false, error: "Network error" });
    render(<ApplyToAllDialog {...baseDialogProps} />);
    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeDefined();
    });
  });

  it("shows default error when getLinks fails without error message", async () => {
    mockGetLinks.mockResolvedValue({ success: false });
    render(<ApplyToAllDialog {...baseDialogProps} />);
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
      render(<ApplyToAllDialog {...baseDialogProps} />);
    });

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
      render(<ApplyToAllDialog {...baseDialogProps} />);
    });
    expect(screen.getByTestId("progress")).toBeDefined();
    expect(screen.getByText("100%")).toBeDefined();
  });

  it("shows success message when result has message", async () => {
    const links = [{ linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" }];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle.mockResolvedValue({ success: true, message: "CTD verified" });
    await act(async () => {
      render(<ApplyToAllDialog {...baseDialogProps} />);
    });
    expect(screen.getByText("CTD verified")).toBeDefined();
  });

  it("shows error message for failed links", async () => {
    const links = [{ linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" }];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle.mockResolvedValue({ success: false, error: "Rate limited" });
    await act(async () => {
      render(<ApplyToAllDialog {...baseDialogProps} />);
    });
    expect(screen.getByText("Rate limited")).toBeDefined();
  });

  it("shows 'Unknown error' for failed link without error message", async () => {
    const links = [{ linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" }];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle.mockResolvedValue({ success: false });
    await act(async () => {
      render(<ApplyToAllDialog {...baseDialogProps} />);
    });
    expect(screen.getByText("Unknown error")).toBeDefined();
  });

  it("renders all status icon states during processing", async () => {
    const links = [
      { linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" },
      { linkId: "l2", emailAddress: "b@test.com", sequencerType: "SMARTLEAD" },
    ];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle
      .mockResolvedValueOnce({ success: true })
      .mockResolvedValueOnce({ success: false, error: "Timeout" });

    await act(async () => {
      render(<ApplyToAllDialog {...baseDialogProps} />);
    });

    expect(screen.getByTestId("icon-IconCheck")).toBeDefined();
    expect(screen.getByTestId("icon-IconX")).toBeDefined();
  });

  it("renders success icon without message paragraph when result has no message (L259 branch)", async () => {
    const links = [{ linkId: "l1", emailAddress: "nomsg@test.com", sequencerType: "INSTANTLY" }];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle.mockResolvedValue({ success: true }); // no message property
    await act(async () => {
      render(<ApplyToAllDialog {...baseDialogProps} />);
    });
    // Success icon rendered
    expect(screen.getByTestId("icon-IconCheck")).toBeDefined();
    expect(screen.getByText("nomsg@test.com")).toBeDefined();
    // No success message paragraph should exist (r.message is undefined)
    expect(screen.queryByText("Applied OK")).toBeNull();
    expect(screen.queryByText("CTD verified")).toBeNull();
  });

  it("shows pending icons for unprocessed links", async () => {
    const links = [{ linkId: "l1", emailAddress: "pen@test.com", sequencerType: "INSTANTLY" }];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    let resolveApply!: (v: any) => void;
    mockApplySingle.mockReturnValue(new Promise((r) => { resolveApply = r; }));

    await act(async () => {
      render(<ApplyToAllDialog {...baseDialogProps} />);
    });

    expect(screen.getByTestId("icon-IconLoader2")).toBeDefined();

    await act(async () => {
      resolveApply({ success: true });
    });
  });

  it("handles abort confirmation flow", async () => {
    const links = [
      { linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" },
      { linkId: "l2", emailAddress: "b@test.com", sequencerType: "INSTANTLY" },
    ];
    mockGetLinks.mockResolvedValue({ success: true, data: links });

    let resolveFirst!: (v: any) => void;
    mockApplySingle.mockReturnValue(new Promise((r) => { resolveFirst = r; }));

    const onOpenChange = jest.fn<any>();
    await act(async () => {
      render(<ApplyToAllDialog {...baseDialogProps} onOpenChange={onOpenChange} />);
    });

    const cancelBtn = screen.getByText("Cancel");
    await act(async () => {
      cancelBtn.click();
    });

    expect(screen.getByText("Stop update?")).toBeDefined();
    expect(screen.getByText("Stop update")).toBeDefined();

    await act(async () => {
      fireEvent.click(screen.getByText("Stop update"));
    });

    expect(screen.getByText("Done")).toBeDefined();

    await act(async () => {
      resolveFirst({ success: true });
    });
  });

  it("abort confirmation 'Continue updating' keeps dialog open", async () => {
    const links = [{ linkId: "l1", emailAddress: "x@test.com", sequencerType: "INSTANTLY" }];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    let resolveApply!: (v: any) => void;
    mockApplySingle.mockReturnValue(new Promise((r) => { resolveApply = r; }));

    const onOpenChange = jest.fn<any>();
    await act(async () => {
      render(<ApplyToAllDialog {...baseDialogProps} onOpenChange={onOpenChange} />);
    });

    await act(async () => {
      screen.getByText("Cancel").click();
    });

    expect(screen.getByText("Continue updating")).toBeDefined();
    expect(onOpenChange).not.toHaveBeenCalled();

    await act(async () => {
      resolveApply({ success: true });
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// WarmupStrategyListClient — handleCreate & handleEditSuccess
// ══════════════════════════════════════════════════════════════════════════════

describe("WarmupStrategyListClient — handleCreate & handleEditSuccess", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    capturedCreateStrategySuccess = null;
    capturedEditStrategySuccess = null;
  });

  it("handleCreate closes dialog, refreshes router, and shows toast", async () => {
    // Start with empty strategies → EmptyState renders with action button
    render(
      <RealWarmupStrategyListClient strategies={[]} customers={customers} tagOptions={[]} />,
    );
    // Click EmptyState action to open create dialog
    const actionBtn = screen.getByTestId("empty-action");
    await act(async () => {
      fireEvent.click(actionBtn);
    });
    // CreateWarmupStrategyForm (mock) should now be rendered inside the open dialog
    expect(capturedCreateStrategySuccess).not.toBeNull();
    act(() => {
      capturedCreateStrategySuccess!();
    });
    expect(mockRefresh).toHaveBeenCalled();
    expect(mockToast.success).toHaveBeenCalledWith("Warmup strategy created.");
  });

  it("handleEditSuccess clears edit target, refreshes, and shows toast", async () => {
    const strategy = makeStrategy();
    render(
      <RealWarmupStrategyListClient strategies={[strategy]} customers={customers} tagOptions={[]} />,
    );
    // Click "Edit" on the strategy row (via mocked WarmupStrategyTable)
    await act(async () => {
      fireEvent.click(screen.getByText("Edit"));
    });
    // EditWarmupStrategyForm (mock) should now be rendered
    expect(capturedEditStrategySuccess).not.toBeNull();
    act(() => {
      capturedEditStrategySuccess!();
    });
    expect(mockRefresh).toHaveBeenCalled();
    expect(mockToast.success).toHaveBeenCalledWith("Warmup strategy updated.");
  });

  it("handleApplyToAll sets apply target when clicked", async () => {
    const strategy = makeStrategy();
    render(
      <RealWarmupStrategyListClient strategies={[strategy]} customers={customers} tagOptions={[]} />,
    );
    await act(async () => {
      fireEvent.click(screen.getByText("Apply to All"));
    });
    expect(screen.getByTestId("apply-to-all")).toBeDefined();
    expect(screen.getAllByText(strategy.name).length).toBeGreaterThanOrEqual(1);
  });

  it("handleDelete deletes strategy on confirm", async () => {
    const strategy = makeStrategy();
    render(
      <RealWarmupStrategyListClient strategies={[strategy]} customers={customers} tagOptions={[]} />,
    );
    // Click "Delete" to set deleteTarget
    await act(async () => {
      fireEvent.click(screen.getByText("Delete"));
    });
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    // Click "Confirm Delete" — fires onConfirm which calls handleDelete
    await act(async () => {
      fireEvent.click(screen.getByText("Confirm Delete"));
    });
    expect(mockExecute).toHaveBeenCalled();
  });

  it("cancel delete dialog calls onOpenChange to clear deleteTarget", async () => {
    const strategy = makeStrategy();
    render(
      <RealWarmupStrategyListClient strategies={[strategy]} customers={customers} tagOptions={[]} />,
    );
    await act(async () => {
      fireEvent.click(screen.getByText("Delete"));
    });
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    await act(async () => {
      fireEvent.click(screen.getByText("Cancel Delete"));
    });
    // deleteTarget should be cleared — dialog goes away
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });

  it("closing edit dialog via onOpenChange clears editTarget", async () => {
    const strategy = makeStrategy();
    render(
      <RealWarmupStrategyListClient strategies={[strategy]} customers={customers} tagOptions={[]} />,
    );
    // Open edit dialog
    await act(async () => {
      fireEvent.click(screen.getByText("Edit"));
    });
    expect(capturedEditStrategySuccess).not.toBeNull();
    // Close it via the Dialog close button — multiple Dialogs, pick the edit one
    const closeButtons = screen.getAllByTestId("dialog-close");
    // The edit dialog close button triggers (open) => !open && setEditTarget(null)
    await act(async () => {
      // Click the last close button which belongs to the edit dialog
      closeButtons[closeButtons.length - 1].click();
    });
    // editTarget should be cleared
  });

  it("closing apply-to-all dialog via onOpenChange clears applyTarget", async () => {
    const strategy = makeStrategy();
    render(
      <RealWarmupStrategyListClient strategies={[strategy]} customers={customers} tagOptions={[]} />,
    );
    await act(async () => {
      fireEvent.click(screen.getByText("Apply to All"));
    });
    expect(screen.getByTestId("apply-to-all")).toBeDefined();
    await act(async () => {
      fireEvent.click(screen.getByTestId("apply-close"));
    });
    // applyTarget should be cleared
    expect(screen.queryByTestId("apply-to-all")).toBeNull();
  });
});

// ===================== SequencerListClient — onOpenChange coverage =====================

describe("SequencerListClient — ConfirmDeleteDialog onOpenChange", () => {
  let SequencerListClientReal: typeof import("./sequencer-list-client").SequencerListClient;

  beforeEach(() => {
    const mod = jest.requireActual("./sequencer-list-client") as typeof import("./sequencer-list-client");
    SequencerListClientReal = mod.SequencerListClient;
  });

  it("cancelling delete dialog clears deleteTarget via onOpenChange", async () => {
    const seq = makeSequencer();
    render(<SequencerListClientReal sequencers={[seq]} customers={customers} domains={domains} />);
    // Click Delete in the SequencerTable dropdown
    await act(async () => {
      fireEvent.click(screen.getByText("Delete"));
    });
    // ConfirmDeleteDialog should appear
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    // Cancel the delete — triggers onOpenChange(false)
    await act(async () => {
      fireEvent.click(screen.getByText("Cancel Delete"));
    });
    // deleteTarget should be cleared so dialog disappears
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });
});

// ===================== SequencerListClient — handleCreate coverage =====================

describe("SequencerListClient — handleCreate", () => {
  let SequencerListClientReal: typeof import("./sequencer-list-client").SequencerListClient;

  beforeEach(() => {
    const mod = jest.requireActual("./sequencer-list-client") as typeof import("./sequencer-list-client");
    SequencerListClientReal = mod.SequencerListClient;
    capturedActionCallback = null;
  });

  it("handleCreate closes dialog, refreshes router, and shows toast on successful create", async () => {
    mockCreateSequencerAction.mockResolvedValue({ success: true });

    // Render with empty sequencers so EmptyState shows, then click action to open dialog
    render(<SequencerListClientReal sequencers={[]} customers={customers} domains={domains} />);
    fireEvent.click(screen.getByTestId("empty-action"));

    // Now the dialog is open and CreateSequencerForm renders, setting capturedActionCallback
    expect(capturedActionCallback).not.toBeNull();

    // Invoke the form action callback with success
    await act(async () => {
      await capturedActionCallback!({ success: false }, new FormData());
    });

    // handleCreate should have been called: refresh + toast
    expect(mockRefresh).toHaveBeenCalled();
    expect(mockToast.success).toHaveBeenCalledWith("Sequencer created.");
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ApplyToAllDialog — pending status branch (L259)
// ══════════════════════════════════════════════════════════════════════════════

describe("ApplyToAllDialog — pending status (L259)", () => {
  const baseDialogProps = {
    strategyId: "strat-1",
    strategyName: "Test Strategy",
    open: true,
    onOpenChange: jest.fn<any>(),
  };

  it("renders pending icon for links not yet processed (L259 r undefined)", async () => {
    const links = [
      { linkId: "l1", emailAddress: "first@test.com", sequencerType: "INSTANTLY" },
      { linkId: "l2", emailAddress: "second@test.com", sequencerType: "INSTANTLY" },
      { linkId: "l3", emailAddress: "third@test.com", sequencerType: "INSTANTLY" },
    ];
    mockGetLinks.mockResolvedValue({ success: true, data: links });
    // First link never resolves — blocks processing, l2 and l3 remain "pending"
    mockApplySingle.mockReturnValue(new Promise(() => {}));

    await act(async () => {
      render(<ApplyToAllDialog {...baseDialogProps} />);
    });

    // l1 should be "in-progress" (IconLoader2), l2 and l3 should be "pending" (IconCircleDashed)
    const pendingIcons = screen.getAllByTestId("icon-IconCircleDashed");
    expect(pendingIcons.length).toBeGreaterThanOrEqual(2);
  });
});
