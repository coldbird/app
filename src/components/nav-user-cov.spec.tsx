/**
 * Coverage for NavUser component.
 *
 * Targets: signOut callback, user display with/without image
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// ── Navigation ────────────────────────────────────────────────
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn<any>(), refresh: jest.fn<any>() }),
  usePathname: () => "/dashboard",
}));

// ── Link mock ─────────────────────────────────────────────────
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ── signOut action mock ───────────────────────────────────────
const mockSignOut = jest.fn<any>();
jest.mock("@/actions/sign-out.actions", () => ({
  signOutAction: () => mockSignOut(),
}));

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children, ...p }: any) => <div data-testid="avatar" {...p}>{children}</div>,
  AvatarImage: ({ src, alt }: any) => (src ? <img data-testid="avatar-image" src={src} alt={alt} /> : null),
  AvatarFallback: ({ children }: any) => <span data-testid="avatar-fallback">{children}</span>,
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div data-testid="dropdown-menu">{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div data-testid="dropdown-menu-content">{children}</div>,
  DropdownMenuGroup: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick, asChild }: any) => (
    <div data-testid="dropdown-menu-item" onClick={onClick}>{children}</div>
  ),
  DropdownMenuLabel: ({ children }: any) => <div data-testid="dropdown-menu-label">{children}</div>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuTrigger: ({ children }: any) => <div data-testid="dropdown-trigger">{children}</div>,
}));
jest.mock("@/components/ui/sidebar", () => ({
  SidebarMenu: ({ children }: any) => <div>{children}</div>,
  SidebarMenuButton: ({ children, ...p }: any) => <button {...p}>{children}</button>,
  SidebarMenuItem: ({ children }: any) => <div>{children}</div>,
  useSidebar: () => ({ isMobile: false }),
}));

// ── Icon stubs ────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, { get: (_t, name) => (props: any) => <svg data-testid={`icon-${String(name)}`} {...props} /> }),
);

beforeEach(() => {
  jest.clearAllMocks();
});

describe("NavUser", () => {
  let NavUser: any;

  beforeEach(async () => {
    NavUser = (await import("./nav-user")).NavUser;
  });

  const userWithAvatar = {
    name: "John Doe",
    email: "john@example.com",
    avatar: "https://cdn.example.com/avatar.jpg",
  };

  const userWithoutAvatar = {
    name: "Jane Smith",
    email: "jane@example.com",
    avatar: "",
  };

  it("renders user name and email", () => {
    render(<NavUser user={userWithAvatar} />);
    expect(screen.getAllByText("John Doe").length).toBeGreaterThan(0);
    expect(screen.getAllByText("john@example.com").length).toBeGreaterThan(0);
  });

  it("renders avatar image when avatar URL is provided", () => {
    render(<NavUser user={userWithAvatar} />);
    const avatarImages = screen.getAllByTestId("avatar-image");
    expect(avatarImages.length).toBeGreaterThan(0);
    expect(avatarImages[0]).toHaveAttribute("src", "https://cdn.example.com/avatar.jpg");
  });

  it("renders initials fallback", () => {
    render(<NavUser user={userWithAvatar} />);
    const fallbacks = screen.getAllByTestId("avatar-fallback");
    expect(fallbacks.length).toBeGreaterThan(0);
    expect(fallbacks[0].textContent).toBe("JD");
  });

  it("renders single-letter initial for single-name user", () => {
    render(<NavUser user={{ name: "Alice", email: "alice@test.com", avatar: "" }} />);
    const fallbacks = screen.getAllByTestId("avatar-fallback");
    expect(fallbacks[0].textContent).toBe("A");
  });

  it("calls signOutAction when clicking Log out", () => {
    render(<NavUser user={userWithAvatar} />);
    const menuItems = screen.getAllByTestId("dropdown-menu-item");
    const logoutItem = menuItems.find((el) => el.textContent?.includes("Log out"));
    expect(logoutItem).toBeDefined();
    fireEvent.click(logoutItem!);
    expect(mockSignOut).toHaveBeenCalled();
  });

  it("renders Account and Settings links", () => {
    render(<NavUser user={userWithAvatar} />);
    expect(screen.getByText("Account")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("renders without avatar image when avatar is empty string", () => {
    render(<NavUser user={userWithoutAvatar} />);
    // Fallback should show "JS" for Jane Smith
    const fallbacks = screen.getAllByTestId("avatar-fallback");
    expect(fallbacks[0].textContent).toBe("JS");
  });
});
