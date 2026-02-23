import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";

// ─── Navigation ─────────────────────────────────────────────────────────────

const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href, ...props }: any) => <a href={href} {...props}>{children}</a>,
}));

// ─── UI Mocks ───────────────────────────────────────────────────────────────

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>
  ),
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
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
  Dialog: ({ children, open }: any) => open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: (props: any) => <textarea {...props} />,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value }: any) => <div data-testid="select" data-value={value}>{children}</div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: () => <img alt="" />,
}));

// ─── Icons ──────────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () => ({
  IconPlus: () => <svg data-testid="icon-plus" />,
  IconTrash: () => <svg data-testid="icon-trash" />,
  IconCircleCheck: () => <svg data-testid="icon-check" />,
  IconLoader2: () => <svg data-testid="icon-loader" />,
  IconEye: () => <svg data-testid="icon-eye" />,
  IconSearch: () => <svg data-testid="icon-search" />,
  IconX: () => <svg data-testid="icon-x" />,
  IconArrowLeft: () => <svg />,
  IconWorldWww: () => <svg />,
}));

// ─── Hooks ──────────────────────────────────────────────────────────────────

const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: ({ onSuccess }: any = {}) => ({
    execute: (fn: any) => { mockExecute(fn); if (onSuccess) onSuccess(); },
    isPending: false,
  }),
}));

// ─── Shared ─────────────────────────────────────────────────────────────────

jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title, description }: any) => (
    <div data-testid="page-header"><h1>{title}</h1><p>{description}</p>{children}</div>
  ),
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state"><p>{title}</p>{onAction && <button onClick={onAction}>{actionLabel}</button>}</div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, onOpenChange }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <button onClick={onConfirm}>Confirm</button>
        <button onClick={() => onOpenChange?.(false)}>Cancel</button>
      </div>
    ) : null,
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled}>{children}</button>
  ),
  Pagination: ({ page }: any) => <div data-testid="pagination">Page {page}</div>,
  ImageUpload: () => <div data-testid="image-upload" />,
}));

// ─── Actions ────────────────────────────────────────────────────────────────

jest.mock("@/actions/customer.actions", () => ({
  createCustomerAction: jest.fn<any>(),
  deleteCustomerAction: jest.fn<any>(),
  updateCustomerAction: jest.fn<any>(),
}));
jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: jest.fn<any>(),
}));
jest.mock("@/actions/domain.actions", () => ({
  deleteDomainAction: jest.fn<any>(),
}));
jest.mock("@/actions/virtual-profile.actions", () => ({
  deleteVirtualProfileAction: jest.fn<any>(),
}));

// ─── Complex child mocks ───────────────────────────────────────────────────

jest.mock("@/components/domains/domain-onboarding-wizard", () => ({
  DomainOnboardingWizard: ({ open }: any) => open ? <div data-testid="domain-wizard" /> : null,
}));
jest.mock("@/components/profiles/create-profile-dialog", () => ({
  CreateProfileDialog: ({ open }: any) => open ? <div data-testid="create-profile-dialog" /> : null,
}));
jest.mock("@/components/mailboxes/mailbox-list-embedded", () => ({
  MailboxListEmbedded: () => <div data-testid="mailbox-list-embedded" />,
}));

// Filter bar and search bar: NOT mocked, render fully
jest.mock("@/lib/ui-constants", () => ({
  CUSTOMER_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "bg-green-100" },
    PAUSED: { label: "Paused", bg: "bg-yellow-100" },
    CHURNED: { label: "Churned", bg: "bg-red-100" },
  } as Record<string, { label: string; bg: string }>,
  CUSTOMER_STATUS_VALUES: ["ACTIVE", "PAUSED", "CHURNED"],
  CUSTOMER_STATUS_OPTIONS: [
    { value: "ACTIVE", label: "Active" },
    { value: "PAUSED", label: "Paused" },
    { value: "CHURNED", label: "Churned" },
  ],
  DNS_STATUS_VARIANT: { VERIFIED: "success", PENDING: "warning" } as Record<string, string>,
}));
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  getInitials: (name: string) => name.split(" ").map((n: string) => n[0]).join("").toUpperCase(),
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ─── Imports ────────────────────────────────────────────────────────────────

import { CustomerListClient } from "./customer-list-client";
import { CustomerDetailClient } from "./customer-detail-client";
import { CustomerDomainsCard } from "./customer-domains-card";
import { CustomerProfilesCard } from "./customer-profiles-card";

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeCustomerRow(overrides: Partial<any> = {}): any {
  return {
    id: "cust-1", name: "Acme Corp", email: "info@acme.com", phone: null,
    primaryDomain: "acme.com", notes: null, status: "ACTIVE",
    createdAt: "2026-01-01T00:00:00Z",
    _count: { domains: 0, virtualProfiles: 0 },
    domains: [],
    ...overrides,
  };
}

function makeCustomerDetail(overrides: Partial<any> = {}): any {
  return {
    id: "cust-1", name: "Acme Corp", email: null, phone: null,
    primaryDomain: "acme.com", notes: "A note", status: "ACTIVE",
    createdAt: "2026-01-01", domains: [], virtualProfiles: [],
    ...overrides,
  };
}

function makeDomain(overrides: Partial<any> = {}): any {
  return {
    id: "dom-1", name: "acme.com", dnsStatus: "VERIFIED",
    spfConfigured: true, dkimConfigured: true, dmarcConfigured: true,
    _count: { mailboxes: 0 }, mailboxes: [], createdAt: "2026-01-01",
    ...overrides,
  };
}

function makeProfile(overrides: Partial<any> = {}): any {
  return {
    id: "prof-1", firstName: "Jane", lastName: "Doe", photoUrl: null,
    gender: "FEMALE", age: 30, createdAt: "2026-01-01",
    _count: { mailboxes: 0 },
    ...overrides,
  };
}

const defaultListProps = {
  customers: [] as any[], total: 0, page: 1, pageSize: 20,
  statusCounts: { ACTIVE: 0 }, filters: { statuses: [] as string[], search: "" },
};

// ─── beforeEach ─────────────────────────────────────────────────────────────

beforeEach(() => { jest.clearAllMocks(); });

// ===========================================================================
// 1. CustomerListClient — interaction tests
// ===========================================================================

describe("CustomerListClient — interactions", () => {
  it("opens create dialog from EmptyState onAction", () => {
    render(<CustomerListClient {...defaultListProps} />);
    // EmptyState has "Add your first customer" button
    const actionBtn = screen.getByText("Add your first customer");
    fireEvent.click(actionBtn);
    // After clicking, the create dialog should open
    expect(screen.getByRole("heading", { name: "Add Customer" })).toBeInTheDocument();
  });

  it("opens delete dialog when trash icon is clicked", () => {
    const noChildCustomer = makeCustomerRow({ _count: { domains: 0, virtualProfiles: 0 }, domains: [] });
    render(<CustomerListClient {...defaultListProps} customers={[noChildCustomer]} total={1} />);
    const trashIcon = screen.getByTestId("icon-trash");
    const trashBtn = trashIcon.closest("button")!;
    fireEvent.click(trashBtn);
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
  });

  it("calls delete action when confirm is clicked", () => {
    const noChildCustomer = makeCustomerRow();
    render(<CustomerListClient {...defaultListProps} customers={[noChildCustomer]} total={1} />);
    // Open delete dialog
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    // Confirm delete
    fireEvent.click(screen.getByText("Confirm"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("closes delete dialog on cancel", () => {
    const noChildCustomer = makeCustomerRow();
    render(<CustomerListClient {...defaultListProps} customers={[noChildCustomer]} total={1} />);
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });
});

// ===========================================================================
// 2. CustomerDetailClient — interactions
// ===========================================================================

describe("CustomerDetailClient — interactions", () => {
  it("renders primaryDomain when set", () => {
    render(<CustomerDetailClient customer={makeCustomerDetail({ primaryDomain: "acme.com" })} />);
    expect(screen.getByText("acme.com")).toBeDefined();
  });

  it("does not render primaryDomain span when null", () => {
    render(<CustomerDetailClient customer={makeCustomerDetail({ primaryDomain: null })} />);
    // Should not find a span with the domain text, just the stats line
    expect(screen.getByText(/0 domains/)).toBeDefined();
  });

  it("shows delete button when customer has no children", () => {
    render(<CustomerDetailClient customer={makeCustomerDetail()} />);
    expect(screen.getByText("Delete")).toBeDefined();
  });

  it("calls delete action when confirm is clicked", () => {
    render(<CustomerDetailClient customer={makeCustomerDetail()} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    fireEvent.click(screen.getByText("Confirm"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("hides delete when domains exist", () => {
    const cust = makeCustomerDetail({
      domains: [makeDomain()],
    });
    render(<CustomerDetailClient customer={cust} />);
    expect(screen.queryByText("Delete")).toBeNull();
  });
});

// ===========================================================================
// 3. CustomerDomainsCard — interactions
// ===========================================================================

describe("CustomerDomainsCard — interactions", () => {
  it("opens wizard when Onboard Domain clicked", () => {
    render(<CustomerDomainsCard customerId="c1" customerName="Acme" domains={[]} />);
    fireEvent.click(screen.getByText("Onboard Domain"));
    expect(screen.getByTestId("domain-wizard")).toBeDefined();
  });

  it("opens delete dialog when trash icon clicked for a domain", () => {
    render(<CustomerDomainsCard customerId="c1" customerName="Acme" domains={[makeDomain()]} />);
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
  });

  it("calls delete action on confirm", () => {
    render(<CustomerDomainsCard customerId="c1" customerName="Acme" domains={[makeDomain()]} />);
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    fireEvent.click(screen.getByText("Confirm"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("closes delete dialog on cancel", () => {
    render(<CustomerDomainsCard customerId="c1" customerName="Acme" domains={[makeDomain()]} />);
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });

  it("renders DNS status badge with variant", () => {
    render(<CustomerDomainsCard customerId="c1" customerName="Acme" domains={[makeDomain({ dnsStatus: "VERIFIED" })]} />);
    expect(screen.getByText("VERIFIED")).toBeDefined();
  });
});

// ===========================================================================
// 4. CustomerProfilesCard — interactions
// ===========================================================================

describe("CustomerProfilesCard — interactions", () => {
  it("opens create dialog when Add Profile clicked", () => {
    render(<CustomerProfilesCard customerId="c1" customerName="Acme" profiles={[]} />);
    fireEvent.click(screen.getByText("Add Profile"));
    expect(screen.getByTestId("create-profile-dialog")).toBeDefined();
  });

  it("opens delete dialog when trash icon clicked", () => {
    render(<CustomerProfilesCard customerId="c1" customerName="Acme" profiles={[makeProfile()]} />);
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
  });

  it("calls delete action on confirm", () => {
    render(<CustomerProfilesCard customerId="c1" customerName="Acme" profiles={[makeProfile()]} />);
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    fireEvent.click(screen.getByText("Confirm"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("closes delete dialog on cancel", () => {
    render(<CustomerProfilesCard customerId="c1" customerName="Acme" profiles={[makeProfile()]} />);
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });
});
