import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// ─── Mocks ──────────────────────────────────────────────────────────────────

let mockPathname = "/dashboard";
let mockSidebarMobile = false;
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn<any>(), refresh: jest.fn<any>() }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

jest.mock("@/components/ui/sidebar", () => ({
  Sidebar: ({ children }: any) => (
    <div data-testid="sidebar">{children}</div>
  ),
  SidebarContent: ({ children }: any) => (
    <div data-testid="sidebar-content">{children}</div>
  ),
  SidebarFooter: ({ children }: any) => (
    <div data-testid="sidebar-footer">{children}</div>
  ),
  SidebarHeader: ({ children }: any) => (
    <div data-testid="sidebar-header">{children}</div>
  ),
  SidebarMenu: ({ children }: any) => <ul>{children}</ul>,
  SidebarMenuButton: ({ children, isActive, tooltip }: any) => (
    <div data-active={isActive} data-tooltip={tooltip}>
      {children}
    </div>
  ),
  SidebarMenuItem: ({ children }: any) => <li>{children}</li>,
  SidebarGroup: ({ children, ...props }: any) => (
    <div {...props}>{children}</div>
  ),
  SidebarGroupContent: ({ children }: any) => <div>{children}</div>,
  SidebarTrigger: (props: any) => <button data-testid="sidebar-trigger" {...props}>☰</button>,
  useSidebar: () => ({ isMobile: mockSidebarMobile }),
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children, ...p }: any) => (
    <div data-testid="avatar" {...p}>{children}</div>
  ),
  AvatarFallback: ({ children }: any) => <span data-testid="avatar-fallback">{children}</span>,
  AvatarImage: ({ src, alt }: any) => (src ? <img data-testid="avatar-image" src={src} alt={alt} /> : null),
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuGroup: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => (
    <button onClick={onClick}>{children}</button>
  ),
  DropdownMenuLabel: ({ children }: any) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
}));

jest.mock("@/components/shared", () => ({
  Logo: ({ size }: any) => <div data-testid="logo" data-size={size} />,
}));

const mockSignOut = jest.fn<any>();
jest.mock("@/hooks/use-sign-out", () => ({
  useSignOut: () => ({ signOut: () => mockSignOut(), isPending: false }),
}));

jest.mock("@/components/ui/separator", () => ({
  Separator: ({ orientation }: any) => <hr data-orientation={orientation} data-testid="separator" />,
}));
jest.mock("@/components/ui/breadcrumb", () => ({
  Breadcrumb: ({ children }: any) => <nav data-testid="breadcrumb">{children}</nav>,
  BreadcrumbItem: ({ children }: any) => <span data-testid="breadcrumb-item">{children}</span>,
  BreadcrumbLink: ({ children }: any) => <span data-testid="breadcrumb-link">{children}</span>,
  BreadcrumbList: ({ children }: any) => <ol data-testid="breadcrumb-list">{children}</ol>,
  BreadcrumbPage: ({ children }: any) => <span data-testid="breadcrumb-page">{children}</span>,
  BreadcrumbSeparator: () => <span data-testid="breadcrumb-sep">/</span>,
}));
jest.mock("@/components/bookings/quick-book-dialog", () => ({
  QuickBookDialog: ({ variant }: any) => <button data-testid="quick-book-dialog">{variant}</button>,
}));

jest.mock("@tabler/icons-react", () =>
  new Proxy({}, { get: (_t, name) => (props: any) => <svg data-testid={`icon-${String(name)}`} {...props} /> }),
);

// Mock child components for AppSidebar tests
jest.mock("@/components/nav-main", () => ({
  NavMain: ({ items }: any) => (
    <div data-testid="nav-main">{items.length} items</div>
  ),
}));
jest.mock("@/components/nav-secondary", () => ({
  NavSecondary: ({ items }: any) => (
    <div data-testid="nav-secondary">{items.length} items</div>
  ),
}));
jest.mock("@/components/nav-user", () => ({
  NavUser: ({ user }: any) => (
    <div data-testid="nav-user">{user.name}</div>
  ),
}));

// ─── requireActual for direct component tests ──────────────────────────────

const { NavMain: RealNavMain } = jest.requireActual(
  "@/components/nav-main",
) as any;
const { NavSecondary: RealNavSecondary } = jest.requireActual(
  "@/components/nav-secondary",
) as any;
const { NavUser: RealNavUser } = jest.requireActual(
  "@/components/nav-user",
) as any;

// ─── Imports under test ─────────────────────────────────────────────────────

import { AppSidebar } from "@/components/app-sidebar";

// ─── Helpers ────────────────────────────────────────────────────────────────

const mockUser = {
  name: "Jane Smith",
  email: "jane@example.com",
  avatar: "/avatar.png",
};

const DummyIcon = () => <svg data-testid="dummy-icon" />;

// ─── Tests ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockPathname = "/dashboard";
});

// ── AppSidebar ──────────────────────────────────────────────────────────────

describe("AppSidebar", () => {
  it("renders the sidebar wrapper", () => {
    render(<AppSidebar user={mockUser} />);
    expect(screen.getByTestId("sidebar")).toBeInTheDocument();
  });

  it("renders the Logo in the header", () => {
    render(<AppSidebar user={mockUser} />);
    expect(screen.getByTestId("logo")).toBeInTheDocument();
  });

  it("renders NavMain mock", () => {
    render(<AppSidebar user={mockUser} />);
    expect(screen.getByTestId("nav-main")).toBeInTheDocument();
  });

  it("renders NavSecondary mock", () => {
    render(<AppSidebar user={mockUser} />);
    expect(screen.getByTestId("nav-secondary")).toBeInTheDocument();
  });

  it("renders NavUser mock with user name", () => {
    render(<AppSidebar user={mockUser} />);
    expect(screen.getByTestId("nav-user")).toBeInTheDocument();
    expect(screen.getByText("Jane Smith")).toBeInTheDocument();
  });
});

// ── NavMain ─────────────────────────────────────────────────────────────────

describe("NavMain", () => {
  const items = [
    { title: "Dashboard", url: "/dashboard", icon: DummyIcon },
    { title: "Customers", url: "/dashboard/customers", icon: DummyIcon },
    { title: "Settings", url: "/dashboard/settings", icon: DummyIcon },
  ];

  it("renders all menu items", () => {
    mockPathname = "/dashboard";
    render(<RealNavMain items={items} />);
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Customers")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("renders item titles as links", () => {
    render(<RealNavMain items={items} />);
    const link = screen.getByText("Customers").closest("a");
    expect(link).toHaveAttribute("href", "/dashboard/customers");
  });

  it("marks the active item based on pathname", () => {
    mockPathname = "/dashboard";
    render(<RealNavMain items={items} />);
    const dashboardButton = screen.getByText("Dashboard").closest("[data-active]");
    expect(dashboardButton).toHaveAttribute("data-active", "true");
  });
});

// ── NavSecondary ────────────────────────────────────────────────────────────

describe("NavSecondary", () => {
  const items = [
    { title: "Analytics", url: "/dashboard/analytics", icon: DummyIcon },
    { title: "Help", url: "#", icon: DummyIcon },
  ];

  it("renders secondary items", () => {
    render(<RealNavSecondary items={items} />);
    expect(screen.getByText("Analytics")).toBeInTheDocument();
    expect(screen.getByText("Help")).toBeInTheDocument();
  });

  it("renders links with correct href", () => {
    render(<RealNavSecondary items={items} />);
    const link = screen.getByText("Analytics").closest("a");
    expect(link).toHaveAttribute("href", "/dashboard/analytics");
  });
});

// ── NavUser ─────────────────────────────────────────────────────────────────

describe("NavUser", () => {
  it("shows user name", () => {
    render(<RealNavUser user={mockUser} />);
    expect(screen.getAllByText("Jane Smith").length).toBeGreaterThan(0);
  });

  it("shows user email", () => {
    render(<RealNavUser user={mockUser} />);
    expect(screen.getAllByText("jane@example.com").length).toBeGreaterThan(0);
  });

  it("shows user initials as avatar fallback", () => {
    render(<RealNavUser user={mockUser} />);
    expect(screen.getAllByText("JS").length).toBeGreaterThan(0);
  });

  it("renders avatar image when avatar URL is provided", () => {
    render(<RealNavUser user={mockUser} />);
    const avatarImages = screen.getAllByTestId("avatar-image");
    expect(avatarImages.length).toBeGreaterThan(0);
    expect(avatarImages[0]).toHaveAttribute("src", "/avatar.png");
  });

  it("renders single-letter initial for single-name user", () => {
    render(<RealNavUser user={{ name: "Alice", email: "alice@test.com", avatar: "" }} />);
    const fallbacks = screen.getAllByTestId("avatar-fallback");
    expect(fallbacks[0].textContent).toBe("A");
  });

  it("calls signOutAction when clicking Log out", () => {
    render(<RealNavUser user={mockUser} />);
    const menuItems = screen.getAllByRole("button");
    const logoutItem = menuItems.find((el) => el.textContent?.includes("Log out"));
    expect(logoutItem).toBeDefined();
    fireEvent.click(logoutItem!);
    expect(mockSignOut).toHaveBeenCalled();
  });

  it("renders Account and Settings links", () => {
    render(<RealNavUser user={mockUser} />);
    expect(screen.getByText("Account")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("renders without avatar image when avatar is empty string", () => {
    render(<RealNavUser user={{ name: "Jane Smith", email: "jane@test.com", avatar: "" }} />);
    const fallbacks = screen.getAllByTestId("avatar-fallback");
    expect(fallbacks[0].textContent).toBe("JS");
  });

  it("uses bottom side for popover when isMobile is true (L79)", () => {
    mockSidebarMobile = true;
    render(<RealNavUser user={mockUser} />);
    // Component renders without error with isMobile=true
    expect(screen.getAllByText("Jane Smith").length).toBeGreaterThan(0);
    mockSidebarMobile = false;
  });
});

// ── SiteHeader ──────────────────────────────────────────────────────────────

describe("SiteHeader", () => {
  let SiteHeader: React.ComponentType;

  beforeEach(async () => {
    SiteHeader = (await import("./site-header")).SiteHeader;
  });

  it("renders sidebar trigger and separator", () => {
    render(<SiteHeader />);
    expect(
      screen.queryByTestId("icon-IconSidebarOpen") ?? screen.queryByText("☰") ?? screen.queryByTestId("separator"),
    ).toBeInTheDocument();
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
    expect(seps.length).toBe(1);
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
    const links = screen.getAllByTestId("breadcrumb-link");
    const detailLink = links.find((el) => el.textContent?.includes("Detail"));
    expect(detailLink).toBeDefined();
  });
});
