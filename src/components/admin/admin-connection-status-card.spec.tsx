import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { AdminConnectionStatusCard } from "./admin-connection-status-card";

jest.mock("@/actions/admin.actions", () => ({
  triggerMailboxConnectionCheckAction: jest.fn(),
}));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));
jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

import { triggerMailboxConnectionCheckAction } from "@/actions/admin.actions";

const mockTrigger = triggerMailboxConnectionCheckAction as jest.MockedFunction<
  typeof triggerMailboxConnectionCheckAction
>;

describe("AdminConnectionStatusCard", () => {
  it("renders 'Never checked' state when lastConnectionCheck is null", () => {
    render(
      <AdminConnectionStatusCard
        status="ACTIVE"
        connectionError={null}
        lastConnectionCheck={null}
      />,
    );
    expect(screen.getByText(/never checked/i)).toBeInTheDocument();
  });

  it("renders 'Connected' state when status is not DISCONNECTED and lastConnectionCheck is set", () => {
    render(
      <AdminConnectionStatusCard
        status="ACTIVE"
        connectionError={null}
        lastConnectionCheck="2026-04-30T10:00:00.000Z"
      />,
    );
    expect(screen.getByText(/connected/i)).toBeInTheDocument();
  });

  it("renders 'Disconnected' state with error message when status is DISCONNECTED", () => {
    render(
      <AdminConnectionStatusCard
        status="DISCONNECTED"
        connectionError="SMTP failed: Invalid credentials"
        lastConnectionCheck="2026-04-30T10:00:00.000Z"
      />,
    );
    expect(screen.getByText(/disconnected/i)).toBeInTheDocument();
    expect(
      screen.getByText(/SMTP failed: Invalid credentials/i),
    ).toBeInTheDocument();
  });

  it("falls back to generic message when DISCONNECTED but no connectionError text", () => {
    render(
      <AdminConnectionStatusCard
        status="DISCONNECTED"
        connectionError={null}
        lastConnectionCheck="2026-04-30T10:00:00.000Z"
      />,
    );
    expect(screen.getByText(/disconnected/i)).toBeInTheDocument();
    expect(screen.getByText(/no error details/i)).toBeInTheDocument();
  });

  it("shows the last-checked timestamp when present", () => {
    const past = new Date(Date.now() - 1000 * 60 * 60).toISOString(); // 1 hour ago
    render(
      <AdminConnectionStatusCard
        status="ACTIVE"
        connectionError={null}
        lastConnectionCheck={past}
      />,
    );
    expect(screen.getByText(/last checked/i)).toBeInTheDocument();
  });

  it("does NOT render the re-check button when mailboxId is omitted", () => {
    render(
      <AdminConnectionStatusCard
        status="ACTIVE"
        connectionError={null}
        lastConnectionCheck={null}
      />,
    );
    expect(screen.queryByRole("button", { name: /re-check/i })).toBeNull();
  });

  it("renders the re-check button when mailboxId is provided", () => {
    render(
      <AdminConnectionStatusCard
        mailboxId="mbx1"
        status="ACTIVE"
        connectionError={null}
        lastConnectionCheck={null}
      />,
    );
    expect(
      screen.getByRole("button", { name: /re-check/i }),
    ).toBeInTheDocument();
  });

  it("calls triggerMailboxConnectionCheckAction with the mailboxId on click", async () => {
    mockTrigger.mockResolvedValue({ success: true, data: { enqueued: true } });
    render(
      <AdminConnectionStatusCard
        mailboxId="mbx1"
        status="DISCONNECTED"
        connectionError="boom"
        lastConnectionCheck={null}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /re-check/i }));

    // Wait a tick for the transition to call the action
    await new Promise((r) => setTimeout(r, 0));
    expect(mockTrigger).toHaveBeenCalledWith("mbx1");
  });
});
