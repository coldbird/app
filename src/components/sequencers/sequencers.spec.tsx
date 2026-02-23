import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";
import type { SequencerRow, WarmupStrategyRow, CustomerOption, DomainOption } from "@/types";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

let mockFormState: any = { success: false };
let mockFormAction: any = jest.fn<any>();
jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return { ...actual, useActionState: jest.fn<any>(() => [mockFormState, mockFormAction]) };
});

jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
}));

jest.mock("sonner", () => ({ toast: { success: jest.fn<any>(), error: jest.fn<any>() } }));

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
  Select: ({ children }: any) => <div data-testid="select">{children}</div>,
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
  DropdownMenuItem: ({ children, onClick }: any) => <button onClick={onClick}>{children}</button>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
}));

// Icons
jest.mock("@tabler/icons-react", () => ({
  IconPlus: () => <svg data-testid="icon-plus" />,
  IconTrash: () => <svg data-testid="icon-trash" />,
  IconRefresh: () => <svg data-testid="icon-refresh" />,
  IconDotsVertical: () => <svg />,
  IconPlugConnectedX: () => <svg />,
  IconPlugConnected: () => <svg />,
  IconFlame: () => <svg />,
  IconFlameOff: () => <svg />,
  IconWorld: () => <svg data-testid="icon-world" />,
  IconUsers: () => <svg data-testid="icon-users" />,
}));

// Shared components
jest.mock("@/components/shared", () => ({
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      {onAction && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm }: any) =>
    open ? <div data-testid="delete-dialog"><button onClick={onConfirm}>Confirm</button></div> : null,
  SubmitButton: ({ children }: any) => <button type="submit">{children}</button>,
  FormErrorBanner: ({ state }: any) => state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
  FieldError: ({ errors }: any) => errors?.length ? <span>{errors[0]}</span> : null,
}));

jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: jest.fn<any>(), isPending: false }),
}));

jest.mock("@/actions/sequencer.actions", () => ({
  createSequencerAction: jest.fn<any>(),
  deleteSequencerAction: jest.fn<any>(),
  revalidateSequencerAction: jest.fn<any>(),
}));
jest.mock("@/actions/warmup-strategy.actions", () => ({
  deleteWarmupStrategyAction: jest.fn<any>(),
}));

jest.mock("@/lib/ui-constants", () => ({
  SEQUENCER_TYPE_CONFIG: { INSTANTLY: { label: "Instantly", icon: "⚡", bg: "" } } as Record<string, any>,
  SEQUENCER_STATUS_CONFIG: { ACTIVE: { label: "Active", bg: "" }, INVALID: { label: "Invalid", bg: "" } } as Record<string, any>,
  SEQUENCER_TYPE_OPTIONS: ["INSTANTLY"],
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
  WarmupStrategyTable: () => <div data-testid="strategy-table" />,
}));
jest.mock("./create-warmup-strategy-form", () => ({
  CreateWarmupStrategyForm: () => <div data-testid="create-strategy-form" />,
}));
jest.mock("./edit-warmup-strategy-form", () => ({
  EditWarmupStrategyForm: () => <div data-testid="edit-strategy-form" />,
}));
jest.mock("./apply-to-all-dialog", () => ({
  ApplyToAllDialog: () => <div data-testid="apply-to-all" />,
}));

// ---------------------------------------------------------------------------
// Imports under test
// ---------------------------------------------------------------------------

import { SequencerTable } from "./sequencer-table";
import { CreateSequencerForm } from "./create-sequencer-form";
import { SequencerPageClient } from "./sequencer-page-client";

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
];

const domains: DomainOption[] = [
  { id: "dom-1", name: "acme.com", customerId: "cust-1" },
];

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

beforeEach(() => {
  jest.clearAllMocks();
  mockFormState = { success: false };
  mockFormAction = jest.fn<any>();
  (React.useActionState as jest.Mock<any>).mockReturnValue([mockFormState, mockFormAction]);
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
