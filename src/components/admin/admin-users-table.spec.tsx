import { describe, it, expect, jest } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
const mockPush = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/admin/users",
}));

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, type, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} type={type} {...props}>{children}</button>
  ),
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children, colSpan }: any) => <td colSpan={colSpan}>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));

import { AdminUsersTable, type SerializedAdminUserRow } from "./admin-users-table";

const makeUser = (overrides: Partial<SerializedAdminUserRow> = {}): SerializedAdminUserRow => ({
  id: "user_1",
  name: "Alice Smith",
  email: "alice@example.com",
  emailVerified: "2026-01-01T00:00:00.000Z",
  createdAt: "2026-01-01T00:00:00.000Z",
  onboardingCompletedAt: "2026-01-02T00:00:00.000Z",
  phone: "+919876543210",
  phoneVerified: true,
  whatsappConsent: true,
  customerCount: 2,
  domainCount: 5,
  mailboxCount: 10,
  labels: [],
  ...overrides,
});

const defaultProps = {
  users: [makeUser()],
  total: 1,
  page: 1,
  pageSize: 20,
  search: "",
};

describe("AdminUsersTable", () => {
  it("renders user name and email", () => {
    render(<AdminUsersTable {...defaultProps} />);
    expect(screen.getByText("Alice Smith")).toBeTruthy();
    expect(screen.getByText("alice@example.com")).toBeTruthy();
  });

  it("renders phone number and verified badge", () => {
    render(<AdminUsersTable {...defaultProps} />);
    expect(screen.getByText("+919876543210")).toBeTruthy();
    expect(screen.getAllByText("Verified").length).toBeGreaterThan(0);
  });

  it("shows phone Unverified badge when phoneVerified is false", () => {
    render(
      <AdminUsersTable
        {...defaultProps}
        users={[makeUser({ phoneVerified: false })]}
      />,
    );
    expect(screen.getAllByText("Unverified").length).toBeGreaterThan(0);
  });

  it("shows dash when no phone is set", () => {
    render(
      <AdminUsersTable
        {...defaultProps}
        users={[makeUser({ phone: null })]}
      />,
    );
    expect(screen.getByText("—")).toBeTruthy();
  });

  it("shows WhatsApp opted in badge when whatsappConsent is true", () => {
    render(<AdminUsersTable {...defaultProps} />);
    expect(screen.getByText("Opted in")).toBeTruthy();
  });

  it("shows WhatsApp not opted in badge when whatsappConsent is false but phone present", () => {
    render(
      <AdminUsersTable
        {...defaultProps}
        users={[makeUser({ whatsappConsent: false })]}
      />,
    );
    expect(screen.getByText("Not opted in")).toBeTruthy();
  });

  it("shows wa.me link when phone is present", () => {
    render(<AdminUsersTable {...defaultProps} />);
    const link = screen.getByRole("link", { name: /Open chat/i });
    expect(link).toBeTruthy();
    expect((link as HTMLAnchorElement).href).toContain("wa.me/919876543210");
    expect((link as HTMLAnchorElement).target).toBe("_blank");
  });

  it("shows Not opted in badge without link when no phone", () => {
    render(
      <AdminUsersTable
        {...defaultProps}
        users={[makeUser({ phone: null, whatsappConsent: false })]}
      />,
    );
    expect(screen.getByText("Not opted in")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Open chat/i })).toBeNull();
  });

  it("shows Verified badge when emailVerified is set", () => {
    render(<AdminUsersTable {...defaultProps} />);
    expect(screen.getAllByText("Verified").length).toBeGreaterThanOrEqual(1);
  });

  it("shows Unverified badge when emailVerified is null", () => {
    render(
      <AdminUsersTable
        {...defaultProps}
        users={[makeUser({ emailVerified: null })]}
      />,
    );
    expect(screen.getByText("Unverified")).toBeTruthy();
  });


  it("shows Complete onboarding badge when completedAt is set", () => {
    render(<AdminUsersTable {...defaultProps} />);
    expect(screen.getByText("Complete")).toBeTruthy();
  });

  it("shows Incomplete onboarding badge when completedAt is null", () => {
    render(
      <AdminUsersTable
        {...defaultProps}
        users={[makeUser({ onboardingCompletedAt: null })]}
      />,
    );
    expect(screen.getByText("Incomplete")).toBeTruthy();
  });

  it("renders resource counts", () => {
    render(<AdminUsersTable {...defaultProps} />);
    expect(screen.getByText("2")).toBeTruthy();
    expect(screen.getByText("5")).toBeTruthy();
    expect(screen.getByText("10")).toBeTruthy();
  });

  it("shows empty state when no users match", () => {
    render(
      <AdminUsersTable
        {...defaultProps}
        users={[]}
        total={0}
        search="nobody"
      />,
    );
    expect(screen.getByText(/No users matching/)).toBeTruthy();
  });

  it("shows generic empty state when no users and no search", () => {
    render(<AdminUsersTable {...defaultProps} users={[]} total={0} />);
    expect(screen.getByText("No users found.")).toBeTruthy();
  });

  it("shows dash for missing user name", () => {
    render(
      <AdminUsersTable
        {...defaultProps}
        users={[makeUser({ name: null })]}
      />,
    );
    expect(screen.getByText("—")).toBeTruthy();
  });

  it("does not show pagination when only one page", () => {
    render(<AdminUsersTable {...defaultProps} total={5} pageSize={20} />);
    expect(screen.queryByRole("button", { name: /prev/i })).toBeNull();
  });

  it("shows pagination when total exceeds pageSize", () => {
    render(
      <AdminUsersTable
        {...defaultProps}
        users={Array.from({ length: 20 }, (_, i) =>
          makeUser({ id: `u${i}`, email: `user${i}@x.com` }),
        )}
        total={45}
        page={1}
        pageSize={20}
      />,
    );
    expect(screen.getByText(/page 1 of 3/)).toBeTruthy();
  });

  it("pre-fills search input with existing search value", () => {
    render(<AdminUsersTable {...defaultProps} search="alice" />);
    const input = screen.getByPlaceholderText(/Search by name or email/);
    expect((input as HTMLInputElement).value).toBe("alice");
  });
});
