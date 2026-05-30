/**
 * @file admin-connection-test-card.spec.tsx
 *
 * Tests for AdminConnectionTestCard focusing on the auto-activation flow
 * triggered when a COLD_INFRA mailbox passes connection verification.
 */

import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AdminConnectionTestCard } from "./admin-connection-test-card";

// ─── Mocks ────────────────────────────────────────────────────────────────

const mockRefresh = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mockRefresh }) }));

const mockVerifyCredentialsAction = jest.fn();
const mockInitiateM365OAuthAction = jest.fn();
const mockDisconnectM365OAuthAction = jest.fn();
jest.mock("@/actions/admin.actions", () => ({
  verifyCredentialsAction: (...args: unknown[]) => mockVerifyCredentialsAction(...args),
  initiateM365OAuthAction: (...args: unknown[]) => mockInitiateM365OAuthAction(...args),
  disconnectM365OAuthAction: (...args: unknown[]) => mockDisconnectM365OAuthAction(...args),
}));

const mockToastSuccess = jest.fn();
const mockToastError = jest.fn();
jest.mock("sonner", () => ({
  toast: { success: (...args: unknown[]) => mockToastSuccess(...args), error: (...args: unknown[]) => mockToastError(...args) },
}));

// ─── Helpers ──────────────────────────────────────────────────────────────

function renderCard(props: Partial<React.ComponentProps<typeof AdminConnectionTestCard>> = {}) {
  return render(
    <AdminConnectionTestCard
      mailboxId="mb_ci"
      provider="COLD_INFRA"
      emailAddress="user@ci.example.com"
      {...props}
    />,
  );
}

// ─── Tests ────────────────────────────────────────────────────────────────

describe("AdminConnectionTestCard — auto-activation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows a success toast and refreshes when autoActivated=true", async () => {
    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: { imap: { success: true }, smtp: { success: true }, autoActivated: true },
    });

    renderCard();
    fireEvent.click(screen.getByRole("button", { name: /test connection/i }));

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith("Mailbox automatically confirmed and activated.");
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  it("does NOT toast or refresh when autoActivated is absent", async () => {
    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: { imap: { success: true }, smtp: { success: true } },
    });

    renderCard();
    fireEvent.click(screen.getByRole("button", { name: /test connection/i }));

    await waitFor(() => {
      expect(mockVerifyCredentialsAction).toHaveBeenCalled();
    });

    expect(mockToastSuccess).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("calls onTestComplete with imap/smtp results", async () => {
    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: { imap: { success: true }, smtp: { success: false }, autoActivated: false },
    });
    const onTestComplete = jest.fn();

    renderCard({ onTestComplete });
    fireEvent.click(screen.getByRole("button", { name: /test connection/i }));

    await waitFor(() => {
      expect(onTestComplete).toHaveBeenCalledWith({ imap: true, smtp: false });
    });
  });
});
