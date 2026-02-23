import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// UI mocks
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => (
    <div data-testid="dialog-footer">{children}</div>
  ),
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    onClick,
    disabled,
    asChild,
    variant,
    ...props
  }: any) => (
    <button
      onClick={onClick}
      disabled={disabled}
      data-variant={variant}
      {...props}
    >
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
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children }: any) => <span data-testid="badge">{children}</span>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, disabled }: any) => (
    <div data-testid="select" data-value={value} data-disabled={disabled}>
      {children}
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => (
    <option value={value}>{children}</option>
  ),
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id }: any) => (
    <input
      type="checkbox"
      role="switch"
      id={id}
      checked={!!checked}
      onChange={() => onCheckedChange?.(!checked)}
    />
  ),
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children }: any) => <td>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: any) => <div>{children}</div>,
  PopoverContent: ({ children }: any) => <div>{children}</div>,
  PopoverTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/command", () => ({
  Command: ({ children }: any) => <div>{children}</div>,
  CommandEmpty: ({ children }: any) => <div>{children}</div>,
  CommandGroup: ({ children }: any) => <div>{children}</div>,
  CommandInput: (props: any) => <input {...props} />,
  CommandItem: ({ children, onSelect }: any) => (
    <div role="option" aria-selected={false} onClick={onSelect}>
      {children}
    </div>
  ),
  CommandList: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => (
    <div data-testid="progress" data-value={value} />
  ),
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));

// Icons
jest.mock("@tabler/icons-react", () => ({
  IconAlertTriangle: () => <svg data-testid="icon-alert" />,
  IconShieldLock: () => <svg />,
  IconShieldCheck: () => <svg />,
  IconPlayerStop: () => <svg />,
  IconPlayerPlay: () => <svg />,
  IconCircleCheck: () => <svg />,
  IconCircleX: () => <svg />,
  IconLoader2: () => <svg />,
  IconClockPause: () => <svg />,
  IconDeviceFloppy: () => <svg />,
  IconX: () => <svg />,
  IconEdit: () => <svg data-testid="icon-edit" />,
  IconLock: () => <svg data-testid="icon-lock" />,
  IconCloud: () => <svg />,
  IconCloudOff: () => <svg />,
  IconPlus: () => <svg />,
  IconRefresh: () => <svg />,
  IconCheck: () => <svg />,
  IconBuilding: () => <svg />,
  IconSelector: () => <svg />,
}));

// Mock useServerAction
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));

// Mock actions
jest.mock("@/actions/dns-record.actions", () => ({
  requestDnsEditOtpAction: jest.fn<any>(),
  verifyDnsEditOtpAction: jest.fn<any>(),
  createDnsRecordAction: jest.fn<any>(),
  updateDnsRecordAction: jest.fn<any>(),
  listDnsRecordsAction: jest
    .fn<any>()
    .mockResolvedValue({ success: true, data: [] }),
  getDnsEditSessionAction: jest
    .fn<any>()
    .mockResolvedValue({ success: true, data: { active: false } }),
}));
jest.mock("@/actions/domain-onboarding.actions", () => ({
  onboardingAutoUpdateNameserversAction: jest.fn<any>(),
  onboardingCheckNameserversAction: jest.fn<any>(),
  onboardingFinalizeAction: jest.fn<any>(),
}));
jest.mock("@/actions/domain.actions", () => ({
  verifyDomainDnsAction: jest.fn<any>(),
}));

// Mock DNS types
jest.mock("@/types/dns-record.types", () => ({
  EDITABLE_DNS_RECORD_TYPES: ["A", "AAAA", "CNAME", "MX", "TXT"],
  PROXYABLE_TYPES: ["A", "AAAA", "CNAME"],
  PRIORITY_TYPES: ["MX"],
  TTL_OPTIONS: [
    { value: 1, label: "Auto" },
    { value: 300, label: "5 min" },
  ],
  RECORD_TYPE_PLACEHOLDERS: { A: "1.2.3.4" },
}));

jest.mock("@/lib/ui-constants", () => ({
  DNS_RECORD_TYPE_CONFIG: {
    A: { bg: "bg-blue-500/10" },
    MX: { bg: "bg-green-500/10" },
    NS: { bg: "" },
  },
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// Mock DnsRecordForm used as child inside DnsRecordTable
jest.mock("@/components/domains/dns-record-form", () => ({
  DnsRecordForm: () => <div data-testid="dns-record-form" />,
}));

import { DnsEditUnlockDialog } from "./dns-edit-unlock-dialog";
import { DnsRecordTable } from "./dns-record-table";
import { DomainBulkVerifyDialog } from "./domain-bulk-verify-dialog";
import { DomainCustomerCombobox } from "./domain-customer-combobox";

// Get the REAL DnsRecordForm (the mock above intercepts the module for DnsRecordTable's child usage)
const { DnsRecordForm: RealDnsRecordForm } = jest.requireActual(
  "./dns-record-form",
) as any;

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeDnsRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: "rec-1",
    type: "A",
    name: "example.com",
    content: "1.2.3.4",
    ttl: 1,
    proxied: false,
    ...overrides,
  };
}

// ─── DnsEditUnlockDialog ────────────────────────────────────────────────────

describe("DnsEditUnlockDialog", () => {
  const baseProps = {
    open: true,
    onOpenChange: jest.fn<any>(),
    domainId: "dom-1",
    domainName: "example.com",
    onUnlocked: jest.fn<any>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows 'Enable DNS Editing' title when open", () => {
    render(<DnsEditUnlockDialog {...baseProps} />);
    expect(screen.getByText("Enable DNS Editing")).toBeDefined();
  });

  it("shows warning step description mentioning domain name", () => {
    render(<DnsEditUnlockDialog {...baseProps} />);
    expect(
      screen.getByText(
        "Verify your identity to edit DNS records for example.com.",
      ),
    ).toBeDefined();
  });

  it("shows 'I understand, send code' button on warning step", () => {
    render(<DnsEditUnlockDialog {...baseProps} />);
    expect(screen.getByText("I understand, send code")).toBeDefined();
  });

  it("shows Cancel button on warning step", () => {
    render(<DnsEditUnlockDialog {...baseProps} />);
    expect(screen.getByText("Cancel")).toBeDefined();
  });

  it("does not render when open is false", () => {
    render(<DnsEditUnlockDialog {...baseProps} open={false} />);
    expect(screen.queryByText("Enable DNS Editing")).toBeNull();
  });
});

// ─── DnsRecordForm ──────────────────────────────────────────────────────────

describe("DnsRecordForm", () => {
  const baseProps = {
    domainId: "dom-1",
    domainName: "example.com",
    onClose: jest.fn<any>(),
    onSaved: jest.fn<any>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders Type select", () => {
    render(<RealDnsRecordForm {...baseProps} />);
    expect(screen.getByText("Type")).toBeDefined();
  });

  it("renders Name input", () => {
    render(<RealDnsRecordForm {...baseProps} />);
    expect(screen.getByText("Name")).toBeDefined();
  });

  it("renders Content input", () => {
    render(<RealDnsRecordForm {...baseProps} />);
    expect(screen.getByText("Content")).toBeDefined();
  });

  it("renders TTL select", () => {
    render(<RealDnsRecordForm {...baseProps} />);
    expect(screen.getByText("TTL")).toBeDefined();
  });

  it("shows 'Create' button for new records", () => {
    render(<RealDnsRecordForm {...baseProps} />);
    expect(screen.getByText("Create")).toBeDefined();
  });

  it("shows 'Update' button when editing an existing record", () => {
    const record = makeDnsRecord();
    render(<RealDnsRecordForm {...baseProps} record={record as any} />);
    expect(screen.getByText("Update")).toBeDefined();
  });

  it("shows Cancel button", () => {
    render(<RealDnsRecordForm {...baseProps} />);
    expect(screen.getByText("Cancel")).toBeDefined();
  });
});

// ─── DnsRecordTable ─────────────────────────────────────────────────────────

describe("DnsRecordTable", () => {
  const baseProps = {
    records: [] as any[],
    domainId: "dom-1",
    domainName: "example.com",
    editingEnabled: false,
    onRecordSaved: jest.fn<any>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows 'No DNS records found' when records are empty", () => {
    render(<DnsRecordTable {...baseProps} />);
    expect(screen.getByText("No DNS records found.")).toBeDefined();
  });

  it("shows table headers when records exist", () => {
    const records = [makeDnsRecord()];
    render(<DnsRecordTable {...baseProps} records={records as any} />);
    expect(screen.getByText("Type")).toBeDefined();
    expect(screen.getByText("Name")).toBeDefined();
    expect(screen.getByText("Content")).toBeDefined();
    expect(screen.getByText("Proxy")).toBeDefined();
    expect(screen.getByText("TTL")).toBeDefined();
  });

  it("renders record type as badge", () => {
    const records = [makeDnsRecord({ type: "A" })];
    render(<DnsRecordTable {...baseProps} records={records as any} />);
    const badges = screen.getAllByTestId("badge");
    expect(badges.some((b) => b.textContent === "A")).toBe(true);
  });

  it("renders record name and content", () => {
    const records = [
      makeDnsRecord({ name: "mail.example.com", content: "10.0.0.1" }),
    ];
    render(<DnsRecordTable {...baseProps} records={records as any} />);
    // Name appears in both TooltipTrigger and TooltipContent
    expect(screen.getAllByText("mail.example.com").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("10.0.0.1").length).toBeGreaterThanOrEqual(1);
  });

  it("shows lock icon for NS records", () => {
    const records = [
      makeDnsRecord({ id: "ns-1", type: "NS", name: "example.com", content: "ns1.example.com" }),
    ];
    render(<DnsRecordTable {...baseProps} records={records as any} />);
    expect(screen.getByTestId("icon-lock")).toBeDefined();
  });

  it("shows edit button for non-NS records when editing is enabled", () => {
    const records = [makeDnsRecord({ type: "A" })];
    render(
      <DnsRecordTable
        {...baseProps}
        records={records as any}
        editingEnabled={true}
      />,
    );
    expect(screen.getByTestId("icon-edit")).toBeDefined();
  });
});

// ─── DomainBulkVerifyDialog ─────────────────────────────────────────────────

describe("DomainBulkVerifyDialog", () => {
  const baseProps = {
    open: true,
    onOpenChange: jest.fn<any>(),
    domains: [] as { id: string; name: string }[],
    loading: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows 'Bulk Verify DNS' title", () => {
    render(<DomainBulkVerifyDialog {...baseProps} />);
    expect(screen.getByText("Bulk Verify DNS")).toBeDefined();
  });

  it("shows 'Loading domains...' when loading", () => {
    render(<DomainBulkVerifyDialog {...baseProps} loading={true} />);
    expect(screen.getByText("Loading domains...")).toBeDefined();
  });

  it("shows 'No domains found.' when empty and not loading", () => {
    render(<DomainBulkVerifyDialog {...baseProps} />);
    expect(screen.getByText("No domains found.")).toBeDefined();
  });

  it("shows 'Start Verification' button when domains exist", () => {
    const domains = [{ id: "d-1", name: "example.com" }];
    render(<DomainBulkVerifyDialog {...baseProps} domains={domains} />);
    expect(screen.getByText("Start Verification")).toBeDefined();
  });

  it("does not render when open is false", () => {
    render(<DomainBulkVerifyDialog {...baseProps} open={false} />);
    expect(screen.queryByText("Bulk Verify DNS")).toBeNull();
  });
});

// ─── DomainCustomerCombobox ─────────────────────────────────────────────────

describe("DomainCustomerCombobox", () => {
  const customers = [
    { id: "c-1", name: "Acme Corp" },
    { id: "c-2", name: "Globex Inc" },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders 'All Customers' when no value is selected", () => {
    render(
      <DomainCustomerCombobox
        customers={customers}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    // Button text + CommandItem both render "All Customers"
    const matches = screen.getAllByText("All Customers");
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it("shows selected customer name when a value is provided", () => {
    render(
      <DomainCustomerCombobox
        customers={customers}
        value="c-1"
        onChange={jest.fn<any>()}
      />,
    );
    // Name appears in both the button and the command item
    expect(screen.getAllByText("Acme Corp").length).toBeGreaterThanOrEqual(1);
  });

  it("renders all customer options", () => {
    render(
      <DomainCustomerCombobox
        customers={customers}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Acme Corp")).toBeDefined();
    expect(screen.getByText("Globex Inc")).toBeDefined();
  });
});
