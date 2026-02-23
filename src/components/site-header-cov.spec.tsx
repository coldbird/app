/**
 * Coverage for SiteHeader component.
 *
 * Targets: responsive rendering, breadcrumb navigation items, route labels
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";

// ── Navigation ────────────────────────────────────────────────
let mockPathname = "/dashboard";
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn<any>(), refresh: jest.fn<any>() }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(),
}));

// ── Link mock ─────────────────────────────────────────────────
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/separator", () => ({
  Separator: ({ orientation }: any) => <hr data-orientation={orientation} data-testid="separator" />,
}));
jest.mock("@/components/ui/sidebar", () => ({
  SidebarTrigger: (props: any) => <button data-testid="sidebar-trigger" {...props}>☰</button>,
}));
jest.mock("@/components/ui/breadcrumb", () => ({
  Breadcrumb: ({ children }: any) => <nav data-testid="breadcrumb">{children}</nav>,
  BreadcrumbItem: ({ children }: any) => <span data-testid="breadcrumb-item">{children}</span>,
  BreadcrumbLink: ({ children }: any) => <span data-testid="breadcrumb-link">{children}</span>,
  BreadcrumbList: ({ children }: any) => <ol data-testid="breadcrumb-list">{children}</ol>,
  BreadcrumbPage: ({ children }: any) => <span data-testid="breadcrumb-page">{children}</span>,
  BreadcrumbSeparator: () => <span data-testid="breadcrumb-sep">/</span>,
}));

// ── QuickBookDialog stub ──────────────────────────────────────
jest.mock("@/components/bookings/quick-book-dialog", () => ({
  QuickBookDialog: ({ variant }: any) => <button data-testid="quick-book-dialog">{variant}</button>,
}));

// ── Icon stubs ────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, { get: (_t, name) => (props: any) => <svg data-testid={`icon-${String(name)}`} {...props} /> }),
);

beforeEach(() => {
  jest.clearAllMocks();
  mockPathname = "/dashboard";
});

describe("SiteHeader", () => {
  let SiteHeader: any;

  beforeEach(async () => {
    SiteHeader = (await import("./site-header")).SiteHeader;
  });

  it("renders sidebar trigger and separator", () => {
    render(<SiteHeader />);
    expect(screen.getByTestId("sidebar-trigger")).toBeInTheDocument();
    expect(screen.getByTestId("separator")).toBeInTheDocument();
  });

  it("renders QuickBookDialog with icon variant", () => {
    render(<SiteHeader />);
    expect(screen.getByTestId("quick-book-dialog")).toHaveTextContent("icon");
  });

  it("renders breadcrumb for /dashboard", () => {
    mockPathname = "/dashboard";
    render(<SiteHeader />);
    expect(screen.getByTestId("breadcrumb-page")).toHaveTextContent("Dashboard");
  });

  it("renders breadcrumb for /dashboard/customers", () => {
    mockPathname = "/dashboard/customers";
    render(<SiteHeader />);
    expect(screen.getByTestId("breadcrumb-page")).toHaveTextContent("Customers");
    // Dashboard should be a link (not the last)
    const links = screen.getAllByTestId("breadcrumb-link");
    expect(links.length).toBeGreaterThan(0);
  });

  it("renders breadcrumb with Detail for ID segments", () => {
    mockPathname = "/dashboard/customers/abc123";
    render(<SiteHeader />);
    expect(screen.getByTestId("breadcrumb-page")).toHaveTextContent("Detail");
  });

  it("renders known route labels for multiple segments", () => {
    mockPathname = "/dashboard/mailboxes";
    render(<SiteHeader />);
    expect(screen.getByTestId("breadcrumb-page")).toHaveTextContent("Mailboxes");
  });

  it("renders breadcrumb separators between segments", () => {
    mockPathname = "/dashboard/domains";
    render(<SiteHeader />);
    const seps = screen.getAllByTestId("breadcrumb-sep");
    expect(seps.length).toBe(1); // one separator between dashboard and domains
  });

  it("maps settings route label", () => {
    mockPathname = "/dashboard/settings";
    render(<SiteHeader />);
    expect(screen.getByTestId("breadcrumb-page")).toHaveTextContent("Settings");
  });

  it("maps analytics route label", () => {
    mockPathname = "/dashboard/analytics";
    render(<SiteHeader />);
    expect(screen.getByTestId("breadcrumb-page")).toHaveTextContent("Analytics");
  });

  it("maps bookings route label", () => {
    mockPathname = "/dashboard/bookings";
    render(<SiteHeader />);
    expect(screen.getByTestId("breadcrumb-page")).toHaveTextContent("Bookings");
  });

  it("maps account route label", () => {
    mockPathname = "/dashboard/account";
    render(<SiteHeader />);
    expect(screen.getByTestId("breadcrumb-page")).toHaveTextContent("Account");
  });

  it("renders 'Detail' for ID in non-last BreadcrumbLink position", () => {
    mockPathname = "/dashboard/customers/abc123/edit";
    render(<SiteHeader />);
    // abc123 is isId=true and NOT the last segment → BreadcrumbLink with "Detail"
    const links = screen.getAllByTestId("breadcrumb-link");
    const detailLink = links.find((el) => el.textContent?.includes("Detail"));
    expect(detailLink).toBeDefined();
  });
});
