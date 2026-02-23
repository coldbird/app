import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";

// ─── Mocks ──────────────────────────────────────────────────────────────────

jest.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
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
  useSidebar: () => ({ isMobile: false }),
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => (
    <div data-testid="avatar">{children}</div>
  ),
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: () => <img alt="" />,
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

jest.mock("@/actions/sign-out.actions", () => ({
  signOutAction: jest.fn<any>(),
}));

jest.mock("@tabler/icons-react", () => ({
  IconDashboard: () => <svg data-testid="icon-dashboard" />,
  IconUsers: () => <svg />,
  IconWorld: () => <svg />,
  IconMail: () => <svg />,
  IconSettings: () => <svg />,
  IconHelp: () => <svg />,
  IconChartBar: () => <svg />,
  IconUserCircle: () => <svg />,
  IconPlugConnected: () => <svg />,
  IconFlame: () => <svg />,
  IconCloudDataConnection: () => <svg />,
  IconCalendarEvent: () => <svg />,
  IconMessageReply: () => <svg />,
  IconTag: () => <svg />,
  IconDotsVertical: () => <svg />,
  IconLogout: () => <svg />,
}));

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
    // usePathname mocked to return "/dashboard"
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
    // Name appears in trigger and dropdown label
    expect(screen.getAllByText("Jane Smith").length).toBeGreaterThan(0);
  });

  it("shows user email", () => {
    render(<RealNavUser user={mockUser} />);
    expect(screen.getAllByText("jane@example.com").length).toBeGreaterThan(0);
  });

  it("shows user initials as avatar fallback", () => {
    render(<RealNavUser user={mockUser} />);
    // getInitials("Jane Smith") → "JS"
    expect(screen.getAllByText("JS").length).toBeGreaterThan(0);
  });
});
