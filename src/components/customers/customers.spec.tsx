import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

/* ────────────────────────────── Mocks ────────────────────────────── */

// next/navigation
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
const mockSearchParams = new URLSearchParams();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  useSearchParams: () => mockSearchParams,
}));

// next/link
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

// UI components
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => (
    <span data-testid="badge" {...props}>
      {children}
    </span>
  ),
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  ),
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
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value }: any) => (
    <div data-testid="select" data-value={value}>
      {children}
    </div>
  ),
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

// Icons
jest.mock("@tabler/icons-react", () => ({
  IconPlus: () => <svg data-testid="icon-plus" />,
  IconTrash: () => <svg data-testid="icon-trash" />,
  IconCircleCheck: () => <svg data-testid="icon-check" />,
  IconLoader2: () => <svg data-testid="icon-loader" />,
  IconEye: () => <svg data-testid="icon-eye" />,
  IconSearch: () => <svg data-testid="icon-search" />,
  IconX: () => <svg data-testid="icon-x" />,
  IconArrowLeft: () => <svg data-testid="icon-arrow-left" />,
  IconWorldWww: () => <svg data-testid="icon-world" />,
}));

// useServerAction
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));

// Shared components
jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title, description }: any) => (
    <div data-testid="page-header">
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </div>
  ),
  EmptyState: ({ title, description, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      <p>{description}</p>
      {onAction && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, title, description, onConfirm }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <p>{title}</p>
        <p>{description}</p>
        <button onClick={onConfirm}>Confirm Delete</button>
      </div>
    ) : null,
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled}>
      {children}
    </button>
  ),
  Pagination: ({ page }: any) => <div data-testid="pagination">Page {page}</div>,
  FieldError: ({ errors }: any) =>
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
  FormErrorBanner: ({ state }: any) =>
    state.error ? <div data-testid="error-banner">{state.error}</div> : null,
  ImageUpload: () => <div data-testid="image-upload" />,
}));

// Actions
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

// Complex child components
jest.mock("@/components/domains/domain-onboarding-wizard", () => ({
  DomainOnboardingWizard: () => <div data-testid="domain-wizard" />,
}));
jest.mock("@/components/profiles/create-profile-dialog", () => ({
  CreateProfileDialog: () => <div data-testid="create-profile-dialog" />,
}));
jest.mock("@/components/mailboxes/mailbox-list-embedded", () => ({
  MailboxListEmbedded: () => <div data-testid="mailbox-list-embedded" />,
}));

// NOTE: CustomerFilterBar and CustomerSearchBar are NOT mocked
// so they render fully in both their own tests and when used inside CustomerListClient.

// UI constants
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
  DNS_STATUS_VARIANT: { VERIFIED: "success", PENDING: "warning", FAILED: "destructive" } as Record<
    string,
    string
  >,
  GENDER_OPTIONS: [
    { value: "MALE", label: "Male" },
    { value: "FEMALE", label: "Female" },
  ],
}));

// Utils
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  getInitials: (name: string) =>
    name
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase(),
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

/* ────────────────────────────── Imports ────────────────────────────── */

import { CustomerSearchBar } from "./customer-search-bar";
import { CustomerFilterBar } from "./customer-filter-bar";
import { CustomerListClient } from "./customer-list-client";
import { CustomerDetailClient } from "./customer-detail-client";
import { CustomerDomainsCard } from "./customer-domains-card";
import { CustomerProfilesCard } from "./customer-profiles-card";

/* ────────────────────────────── Helpers ────────────────────────────── */

function makeCustomerRow(overrides: Partial<any> = {}): any {
  return {
    id: "cust-1",
    name: "Acme Corp",
    email: "info@acme.com",
    phone: null,
    primaryDomain: "acme.com",
    notes: null,
    status: "ACTIVE",
    createdAt: "2026-01-01T00:00:00Z",
    _count: { domains: 1, virtualProfiles: 2 },
    domains: [{ _count: { mailboxes: 3 } }],
    ...overrides,
  };
}

function makeCustomerDetail(overrides: Partial<any> = {}): any {
  return {
    id: "cust-1",
    name: "Acme Corp",
    email: "info@acme.com",
    phone: null,
    primaryDomain: "acme.com",
    notes: "A note",
    status: "ACTIVE",
    createdAt: "2026-01-01T00:00:00Z",
    domains: [],
    virtualProfiles: [],
    ...overrides,
  };
}

function makeDomain(overrides: Partial<any> = {}): any {
  return {
    id: "dom-1",
    name: "acme.com",
    dnsStatus: "VERIFIED",
    spfConfigured: true,
    dkimConfigured: true,
    dmarcConfigured: true,
    _count: { mailboxes: 2 },
    mailboxes: [],
    createdAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function makeProfile(overrides: Partial<any> = {}): any {
  return {
    id: "prof-1",
    firstName: "Jane",
    lastName: "Doe",
    photoUrl: null,
    gender: "FEMALE",
    age: 30,
    createdAt: "2026-01-01T00:00:00Z",
    _count: { mailboxes: 0 },
    ...overrides,
  };
}

/* ────────────────────────────── Tests ────────────────────────────── */

beforeEach(() => {
  jest.clearAllMocks();
});

/* ── 1. CustomerSearchBar ────────────────────────────────────────── */

describe("CustomerSearchBar", () => {
  it("renders input with placeholder", () => {
    const onChange = jest.fn<any>();
    render(<CustomerSearchBar value="" onChange={onChange} />);
    expect(screen.getByPlaceholderText("Search customers...")).toBeDefined();
  });

  it("calls onChange when typing", () => {
    const onChange = jest.fn<any>();
    render(<CustomerSearchBar value="" onChange={onChange} />);
    fireEvent.change(screen.getByPlaceholderText("Search customers..."), {
      target: { value: "hello" },
    });
    expect(onChange).toHaveBeenCalledWith("hello");
  });

  it("shows clear button when value is non-empty", () => {
    const onChange = jest.fn<any>();
    render(<CustomerSearchBar value="hello" onChange={onChange} />);
    expect(screen.getByTestId("icon-x")).toBeDefined();
  });

  it("hides clear button when value is empty", () => {
    const onChange = jest.fn<any>();
    render(<CustomerSearchBar value="" onChange={onChange} />);
    expect(screen.queryByTestId("icon-x")).toBeNull();
  });

  it("clears value on clear button click", () => {
    const onChange = jest.fn<any>();
    render(<CustomerSearchBar value="test" onChange={onChange} />);
    // The clear button is a <button> wrapping the IconX
    const clearBtn = screen.getByTestId("icon-x").closest("button")!;
    fireEvent.click(clearBtn);
    expect(onChange).toHaveBeenCalledWith("");
  });
});

/* ── 2. CustomerFilterBar ────────────────────────────────────────── */

describe("CustomerFilterBar", () => {
  const statusCounts = { ACTIVE: 5, PAUSED: 2, CHURNED: 1 };

  it("shows All badge with total count", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: [] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(screen.getByText("All (8)")).toBeDefined();
  });

  it("shows status badges from CUSTOMER_STATUS_VALUES", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: [] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(screen.getByText("Active (5)")).toBeDefined();
    expect(screen.getByText("Paused (2)")).toBeDefined();
    expect(screen.getByText("Churned (1)")).toBeDefined();
  });

  it("toggles status on click", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: [] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    fireEvent.click(screen.getByText("Active (5)"));
    expect(onFiltersChange).toHaveBeenCalledWith({ statuses: ["ACTIVE"] });
  });

  it("clicking All clears statuses", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: ["ACTIVE"] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    fireEvent.click(screen.getByText("All (8)"));
    expect(onFiltersChange).toHaveBeenCalledWith({ statuses: [] });
  });

  it("shows Clear filters button when statuses selected", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: ["ACTIVE"] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(screen.getByText("Clear filters")).toBeDefined();
  });

  it("hides Clear filters when no statuses selected", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: [] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(screen.queryByText("Clear filters")).toBeNull();
  });
});

/* ── 3. CustomerListClient ───────────────────────────────────────── */

describe("CustomerListClient", () => {
  const defaultProps = {
    customers: [] as any[],
    total: 0,
    page: 1,
    pageSize: 20,
    statusCounts: { ACTIVE: 0 },
    filters: { statuses: [] as readonly string[], search: "" },
  };

  it("shows PageHeader with Customers title", () => {
    render(<CustomerListClient {...defaultProps} />);
    expect(screen.getByText("Customers")).toBeDefined();
  });

  it("shows EmptyState when no customers and no filters", () => {
    render(<CustomerListClient {...defaultProps} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No customers yet")).toBeDefined();
  });

  it("shows no-results message when no customers but has filters", () => {
    render(
      <CustomerListClient
        {...defaultProps}
        filters={{ statuses: ["ACTIVE"], search: "" }}
      />,
    );
    expect(screen.getByText("No customers match your filters.")).toBeDefined();
  });

  it("renders customer rows with name and status", () => {
    const customer = makeCustomerRow();
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    expect(screen.getByText("Acme Corp")).toBeDefined();
    expect(screen.getByText("Active")).toBeDefined();
  });

  it("renders primary domain in table row", () => {
    const customer = makeCustomerRow({ primaryDomain: "acme.com" });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    expect(screen.getByText("acme.com")).toBeDefined();
  });

  it("shows delete button for customers with no children", () => {
    const customer = makeCustomerRow({
      _count: { domains: 0, virtualProfiles: 0 },
      domains: [],
    });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    expect(screen.getByTestId("icon-trash")).toBeDefined();
  });

  it("shows view button for customers with children", () => {
    const customer = makeCustomerRow({
      _count: { domains: 2, virtualProfiles: 1 },
      domains: [{ _count: { mailboxes: 5 } }],
    });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    expect(screen.getByTestId("icon-eye")).toBeDefined();
  });

  it("shows '—' when customer primaryDomain is null", () => {
    const customer = makeCustomerRow({ primaryDomain: null });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    expect(screen.getByText("—")).toBeDefined();
  });

  it("falls back to raw status when statusConfig is unknown", () => {
    const customer = makeCustomerRow({ status: "UNKNOWN_STATUS" });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    // Should display raw status as label fallback
    expect(screen.getByText("UNKNOWN_STATUS")).toBeDefined();
  });

  it("shows hasChildren=true when only virtualProfiles count > 0", () => {
    const customer = makeCustomerRow({
      _count: { domains: 0, virtualProfiles: 3 },
      domains: [],
    });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    // hasChildren=true → view icon not trash
    expect(screen.getByTestId("icon-eye")).toBeDefined();
  });

  it("shows no-results when filters have search text but no customers", () => {
    render(
      <CustomerListClient
        {...defaultProps}
        filters={{ statuses: [], search: "nonexistent" }}
      />,
    );
    expect(screen.getByText("No customers match your filters.")).toBeDefined();
  });

  it("computes mailboxCount from domains array", () => {
    const customer = makeCustomerRow({
      _count: { domains: 2, virtualProfiles: 0 },
      domains: [
        { _count: { mailboxes: 3 } },
        { _count: { mailboxes: 7 } },
      ],
    });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    // mailboxCount = 3+7 = 10 → hasChildren = true → view icon
    expect(screen.getByTestId("icon-eye")).toBeDefined();
    expect(screen.getByText("10")).toBeDefined();
  });
});

/* ── 4. CustomerDetailClient ─────────────────────────────────────── */

describe("CustomerDetailClient", () => {
  it("shows customer name in heading", () => {
    render(<CustomerDetailClient customer={makeCustomerDetail()} />);
    expect(screen.getByText("Acme Corp")).toBeDefined();
  });

  it("shows edit form fields", () => {
    render(<CustomerDetailClient customer={makeCustomerDetail()} />);
    expect(screen.getByText("Customer Details")).toBeDefined();
    expect(screen.getByText("Name")).toBeDefined();
    expect(screen.getByText("Primary Domain")).toBeDefined();
    expect(screen.getByText("Notes")).toBeDefined();
    expect(screen.getByText("Status")).toBeDefined();
  });

  it("shows delete button when customer has no children", () => {
    render(
      <CustomerDetailClient
        customer={makeCustomerDetail({ domains: [], virtualProfiles: [] })}
      />,
    );
    expect(screen.getByText("Delete")).toBeDefined();
  });

  it("hides delete button when customer has domains", () => {
    render(
      <CustomerDetailClient
        customer={makeCustomerDetail({
          domains: [makeDomain()],
          virtualProfiles: [],
        })}
      />,
    );
    expect(screen.queryByText("Delete")).toBeNull();
  });

  it("hides delete button when customer has profiles", () => {
    render(
      <CustomerDetailClient
        customer={makeCustomerDetail({
          domains: [],
          virtualProfiles: [makeProfile()],
        })}
      />,
    );
    expect(screen.queryByText("Delete")).toBeNull();
  });

  it("renders mailbox list embedded", () => {
    render(<CustomerDetailClient customer={makeCustomerDetail()} />);
    expect(screen.getByTestId("mailbox-list-embedded")).toBeDefined();
  });
});

/* ── 5. CustomerDomainsCard ──────────────────────────────────────── */

describe("CustomerDomainsCard", () => {
  it("shows domain count in title", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[makeDomain()]}
      />,
    );
    expect(screen.getByText("Domains (1)")).toBeDefined();
  });

  it("shows empty message when no domains", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[]}
      />,
    );
    expect(screen.getByText("No domains yet. Onboard one to get started.")).toBeDefined();
  });

  it("renders domain rows with name", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[makeDomain({ name: "example.com" })]}
      />,
    );
    expect(screen.getByText("example.com")).toBeDefined();
  });

  it("renders DNS badge for domain", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[makeDomain({ dnsStatus: "VERIFIED" })]}
      />,
    );
    expect(screen.getByText("VERIFIED")).toBeDefined();
  });

  it("renders mailbox count", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[makeDomain({ _count: { mailboxes: 5 } })]}
      />,
    );
    expect(screen.getByText("5")).toBeDefined();
  });

  it("renders delete button for domain", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[makeDomain()]}
      />,
    );
    expect(screen.getByTestId("icon-trash")).toBeDefined();
  });

  it("shows Onboard Domain button", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[]}
      />,
    );
    expect(screen.getByText("Onboard Domain")).toBeDefined();
  });
});

/* ── 6. CustomerProfilesCard ─────────────────────────────────────── */

describe("CustomerProfilesCard", () => {
  it("shows profile count in title", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[makeProfile()]}
      />,
    );
    expect(screen.getByText("Virtual Profiles (1)")).toBeDefined();
  });

  it("shows empty message when no profiles", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[]}
      />,
    );
    expect(screen.getByText("No profiles yet. Add one to get started.")).toBeDefined();
  });

  it("renders profile row with avatar and name", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[makeProfile({ firstName: "Jane", lastName: "Doe" })]}
      />,
    );
    expect(screen.getByText("Jane Doe")).toBeDefined();
    expect(screen.getByTestId("avatar")).toBeDefined();
    expect(screen.getByText("JD")).toBeDefined();
  });

  it("renders gender and age", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[makeProfile({ gender: "FEMALE", age: 30 })]}
      />,
    );
    expect(screen.getByText("FEMALE")).toBeDefined();
    expect(screen.getByText("30")).toBeDefined();
  });

  it("renders mailbox count for profile", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[makeProfile({ _count: { mailboxes: 4 } })]}
      />,
    );
    expect(screen.getByText("4")).toBeDefined();
  });

  it("disables delete for profiles with mailboxes", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[makeProfile({ _count: { mailboxes: 2 } })]}
      />,
    );
    // The delete button wrapping IconTrash should be disabled
    const trashIcon = screen.getByTestId("icon-trash");
    const btn = trashIcon.closest("button")!;
    expect(btn.disabled).toBe(true);
  });

  it("enables delete for profiles without mailboxes", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[makeProfile({ _count: { mailboxes: 0 } })]}
      />,
    );
    const trashIcon = screen.getByTestId("icon-trash");
    const btn = trashIcon.closest("button")!;
    expect(btn.disabled).toBe(false);
  });
});
