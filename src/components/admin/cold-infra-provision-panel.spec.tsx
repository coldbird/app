import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ColdInfraProvisionPanel } from "./cold-infra-provision-panel";
import type { AdminMailboxRow } from "./admin-types";

// ── Navigation mock ───────────────────────────────────────────
const mockRefresh = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/admin/mailboxes/mbx-1",
}));

// ── Action mocks ──────────────────────────────────────────────
import { provisionStalwartForMailboxAction } from "@/actions/admin.actions";
jest.mock("@/actions/admin.actions", () => ({
  startColdInfraProvisionAction: jest.fn(),
  provisionColdInfraMailboxAction: jest.fn(),
  createSenderUsernameForMailboxAction: jest.fn(),
  rotateMailboxImapPasswordAction: jest.fn(),
  testAcsRelayAction: jest.fn(),
  provisionStalwartForMailboxAction: jest.fn(),
}));
const mockProvisionStalwart =
  provisionStalwartForMailboxAction as jest.MockedFunction<
    typeof provisionStalwartForMailboxAction
  >;

// ── useServerAction mock (passthrough execute) ────────────────
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({
    execute: (fn: () => Promise<unknown>) => fn(),
    isPending: false,
  }),
}));

// ── Toast mock ────────────────────────────────────────────────
const mockToastSuccess = jest.fn();
jest.mock("sonner", () => ({
  toast: { success: (...args: unknown[]) => mockToastSuccess(...args) },
}));

// ── Clipboard mock ────────────────────────────────────────────
const mockWriteText = jest.fn<Promise<void>, [string]>().mockResolvedValue();
Object.defineProperty(navigator, "clipboard", {
  value: { writeText: mockWriteText },
  configurable: true,
});

function makeMailbox(overrides: Partial<AdminMailboxRow> = {}): AdminMailboxRow {
  return {
    id: "mbx-1",
    emailAddress: "alice@example.com",
    password: "pass123",
    provider: "COLD_INFRA",
    status: "CREATED",
    isAdmin: false,
    appPassword: null,
    totpSecret: null,
    oauthAccessToken: null,
    oauthTokenExpiresAt: null,
    connectionError: null,
    lastConnectionCheck: null,
    senderUsernameCreated: true,
    smtpHost: "mail.coldbirds.com",
    smtpPort: 587,
    smtpUsername: "alice@example.com",
    smtpPassword: "imap-secret-1234",
    imapHost: "mail.coldbirds.com",
    imapPort: 993,
    imapUsername: "alice@example.com",
    imapPassword: "imap-secret-1234",
    adminNotes: null,
    adminConfirmed: false,
    adminConfirmedAt: null,
    createdAt: "2026-01-01T00:00:00Z",
    domainId: "dom-1",
    domain: {
      id: "dom-1",
      name: "example.com",
      nameserverStatus: "ACTIVE",
      cloudflareZoneId: "zone-1",
    },
    virtualProfile: null,
    sequencerMailboxes: [],
    ...overrides,
  } as AdminMailboxRow;
}

const completedProvision = {
  id: "prov-1",
  status: "COMPLETED",
  failedStep: null,
  stepLog: [],
  errorMessage: null,
  verificationRecords: null,
};

describe("ColdInfraProvisionPanel — IMAP password reveal", () => {
  beforeEach(() => {
    mockToastSuccess.mockClear();
    mockWriteText.mockClear();
    mockRefresh.mockClear();
    mockProvisionStalwart.mockReset();
  });

  it("masks the IMAP password by default", () => {
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox()}
        initialProvision={completedProvision}
        acsSmtpPassword="acs-super-secret-key"
      />
    );
    // The literal secret should not be visible
    expect(screen.queryByText("imap-secret-1234")).not.toBeInTheDocument();
    expect(screen.queryByText("acs-super-secret-key")).not.toBeInTheDocument();
  });

  it("reveals the IMAP password when the eye toggle is clicked", () => {
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox()}
        initialProvision={completedProvision}
        acsSmtpPassword="acs-super-secret-key"
      />
    );
    const toggles = screen.getAllByLabelText(/show password/i);
    fireEvent.click(toggles[0]);
    expect(screen.getByText("imap-secret-1234")).toBeInTheDocument();
  });

  it("copies the IMAP password to the clipboard", async () => {
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox()}
        initialProvision={completedProvision}
        acsSmtpPassword="acs-super-secret-key"
      />
    );
    const copyButtons = screen.getAllByLabelText(/copy password/i);
    fireEvent.click(copyButtons[0]);
    await waitFor(() => {
      expect(mockWriteText).toHaveBeenCalledWith("imap-secret-1234");
    });
    expect(mockToastSuccess).toHaveBeenCalled();
  });

  it("copies the ACS relay password to the clipboard", async () => {
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox()}
        initialProvision={completedProvision}
        acsSmtpPassword="acs-super-secret-key"
      />
    );
    const copyButtons = screen.getAllByLabelText(/copy password/i);
    // 2nd reveal-secret slot = ACS password
    fireEvent.click(copyButtons[1]);
    await waitFor(() => {
      expect(mockWriteText).toHaveBeenCalledWith("acs-super-secret-key");
    });
  });

  it("renders an em-dash and no controls when IMAP password is missing", () => {
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox({ imapPassword: null })}
        initialProvision={completedProvision}
        acsSmtpPassword="acs-super-secret-key"
      />
    );
    // ACS controls still present (1 reveal toggle), IMAP gone
    const toggles = screen.queryAllByLabelText(/show password/i);
    expect(toggles.length).toBe(1);
  });

  it("shows 'Re-sync to Stalwart' when the mailbox already has an IMAP password", () => {
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox()}
        initialProvision={completedProvision}
        acsSmtpPassword="acs-super-secret-key"
      />
    );
    expect(screen.getByText(/re-sync to stalwart/i)).toBeInTheDocument();
    expect(screen.queryByText(/provision stalwart account/i)).not.toBeInTheDocument();
  });

  it("shows 'Provision Stalwart Account' when the mailbox has no IMAP password", () => {
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox({ imapPassword: null })}
        initialProvision={completedProvision}
        acsSmtpPassword="acs-super-secret-key"
      />
    );
    expect(screen.getByText(/provision stalwart account/i)).toBeInTheDocument();
    expect(screen.queryByText(/re-sync to stalwart/i)).not.toBeInTheDocument();
  });

  it("shows inline success after re-sync and refreshes the route", async () => {
    mockProvisionStalwart.mockResolvedValue({ success: true });
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox()}
        initialProvision={completedProvision}
        acsSmtpPassword="acs-super-secret-key"
      />
    );
    fireEvent.click(screen.getByText(/re-sync to stalwart/i));
    await waitFor(() => {
      expect(screen.getByText(/re-synced to stalwart/i)).toBeInTheDocument();
    });
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("shows inline error message when re-sync fails", async () => {
    mockProvisionStalwart.mockResolvedValue({
      success: false,
      error: "Stalwart: Domain not found",
    });
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox()}
        initialProvision={completedProvision}
        acsSmtpPassword="acs-super-secret-key"
      />
    );
    fireEvent.click(screen.getByText(/re-sync to stalwart/i));
    await waitFor(() => {
      expect(screen.getByText(/stalwart: domain not found/i)).toBeInTheDocument();
    });
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("shows inline error when re-sync throws", async () => {
    mockProvisionStalwart.mockRejectedValue(new Error("network down"));
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox()}
        initialProvision={completedProvision}
        acsSmtpPassword="acs-super-secret-key"
      />
    );
    fireEvent.click(screen.getByText(/re-sync to stalwart/i));
    await waitFor(() => {
      expect(screen.getByText(/network down/i)).toBeInTheDocument();
    });
  });

  it("shows Infrastructure Active (not Create Mailbox on Azure) when mailbox is ACTIVE after confirm", () => {
    // Regression: after confirmMailboxOnly sets status=ACTIVE, the panel must still
    // show the 'Infrastructure Active' view because senderUsernameCreated is true.
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox({ status: "ACTIVE", adminConfirmed: true, senderUsernameCreated: true })}
        initialProvision={completedProvision}
        acsSmtpPassword="acs-super-secret-key"
      />
    );
    expect(screen.queryByText(/create mailbox on azure/i)).not.toBeInTheDocument();
    expect(screen.getByText(/coldInfra Infrastructure — Active/i)).toBeInTheDocument();
  });

  it("shows Create Mailbox on Azure when senderUsernameCreated is false", () => {
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox({ senderUsernameCreated: false })}
        initialProvision={completedProvision}
        acsSmtpPassword={null}
      />
    );
    expect(screen.getByText(/create mailbox on azure/i)).toBeInTheDocument();
  });
});
