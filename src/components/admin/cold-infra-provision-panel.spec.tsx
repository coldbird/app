import { render, screen, fireEvent } from "@testing-library/react";
import { ColdInfraProvisionPanel, humanizeError } from "./cold-infra-provision-panel";
import type { AdminMailboxRow } from "./admin-types";

// ── Navigation mock ───────────────────────────────────────────
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn(), push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/admin/mailboxes/mbx-1",
}));

function makeMailbox(overrides: Partial<AdminMailboxRow> = {}): AdminMailboxRow {
  return {
    id: "mbx-1",
    emailAddress: "alice@example.com",
    password: "pass123",
    provider: "COLD_INFRA",
    status: "CREATED",
    isAdmin: false,
    isSystem: false,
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
    smtpPassword: "smtp-pass",
    imapHost: "mail.coldbirds.com",
    imapPort: 993,
    imapUsername: "alice@example.com",
    adminNotes: null,
    adminConfirmed: true,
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
  systemMailboxesCreated: false,
};

// ── humanizeError unit tests ──────────────────────────────────

describe("humanizeError", () => {
  it("humanizes AuthorizationFailed", () => {
    expect(humanizeError("AuthorizationFailed: no access")).toMatch(/RBAC/i);
  });

  it("humanizes username not available", () => {
    expect(humanizeError("The username is not available.")).toMatch(/SMTP username conflict/i);
  });

  it("humanizes alreadyExists", () => {
    expect(humanizeError("alreadyExists: resource exists")).toMatch(/already exists/i);
  });

  it("humanizes DeploymentActive", () => {
    expect(humanizeError("DeploymentActive: still running")).toMatch(/still creating/i);
  });

  it("humanizes DNS propagation errors", () => {
    expect(humanizeError("DomainVerification failed")).toMatch(/DNS records/i);
  });

  it("humanizes Stalwart errors", () => {
    expect(humanizeError("Stalwart: domain not found")).toMatch(/mail server/i);
  });

  it("returns generic message for unknown errors", () => {
    expect(humanizeError("some random error xyz")).toMatch(/technical details/i);
  });
});

// ── Panel render states ───────────────────────────────────────

describe("ColdInfraProvisionPanel", () => {
  it("shows awaiting message when provision is null", () => {
    render(<ColdInfraProvisionPanel mailbox={makeMailbox()} initialProvision={null} />);
    expect(screen.getByText(/awaiting auto-provisioning/i)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows active state with credentials when completed + senderUsernameCreated", () => {
    render(
      <ColdInfraProvisionPanel mailbox={makeMailbox()} initialProvision={completedProvision} />,
    );
    expect(screen.getByText(/coldInfra Infrastructure — Active/i)).toBeInTheDocument();
    expect(screen.getAllByText(/mail\.coldbirds\.com/).length).toBeGreaterThan(0);
    // No action buttons in the active state
    expect(screen.queryByRole("button", { name: /provision/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /stalwart/i })).not.toBeInTheDocument();
  });

  it("shows 'queue provisioning mailboxes' when completed but no senderUsernameCreated", () => {
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox({ senderUsernameCreated: false })}
        initialProvision={completedProvision}
      />,
    );
    expect(screen.getByText(/queue provisioning mailboxes/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /create mailbox/i })).not.toBeInTheDocument();
  });

  it("shows provisioning badge and step progress when in-progress", () => {
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox()}
        initialProvision={{
          ...completedProvision,
          status: "CREATING_RESOURCE_GROUP",
        }}
      />,
    );
    expect(screen.getByText(/provisioning…/i)).toBeInTheDocument();
    expect(screen.getByText("Create Resource Group")).toBeInTheDocument();
  });

  it("shows DNS propagation notice during VERIFYING_DOMAIN", () => {
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox()}
        initialProvision={{
          ...completedProvision,
          status: "VERIFYING_DOMAIN",
        }}
      />,
    );
    expect(screen.getByText(/DNS records must propagate/i)).toBeInTheDocument();
  });

  it("shows humanized error and retry notice on FAILED state", () => {
    render(
      <ColdInfraProvisionPanel
        mailbox={makeMailbox()}
        initialProvision={{
          ...completedProvision,
          status: "FAILED",
          failedStep: "CREATING_RESOURCE_GROUP",
          errorMessage: "AuthorizationFailed: blah",
        }}
      />,
    );
    expect(screen.getByText(/RBAC permissions not yet propagated/i)).toBeInTheDocument();
    expect(screen.getAllByText(/retry automatically/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/retrying…/i)).toBeInTheDocument();
  });

  it("renders queue log toggle and expands entries on click", () => {
    const provision = {
      ...completedProvision,
      status: "VERIFYING_DOMAIN",
      stepLog: [
        { step: "CREATING_RESOURCE_GROUP", status: "ok" as const, at: new Date().toISOString() },
        {
          step: "ADDING_DOMAIN",
          status: "error" as const,
          at: new Date().toISOString(),
          error: "AuthorizationFailed: blah",
        },
      ],
    };
    render(<ColdInfraProvisionPanel mailbox={makeMailbox()} initialProvision={provision} />);
    // Toggle button is visible with count
    expect(screen.getByLabelText(/toggle queue log/i)).toBeInTheDocument();
    expect(screen.getByText(/queue log \(2\)/i)).toBeInTheDocument();
    // Entries are hidden by default
    expect(screen.queryByText("Creating Azure Resource Group")).not.toBeInTheDocument();
    // Click to expand
    fireEvent.click(screen.getByLabelText(/toggle queue log/i));
    expect(screen.getByText("Creating Azure Resource Group")).toBeInTheDocument();
    expect(screen.getByText("Adding custom domain")).toBeInTheDocument();
    expect(screen.getByText(/RBAC permissions not yet propagated/i)).toBeInTheDocument();
  });

  it("expands technical details when toggle is clicked", () => {
    const provision = {
      ...completedProvision,
      status: "VERIFYING_DOMAIN",
      stepLog: [
        {
          step: "ADDING_DOMAIN",
          status: "error" as const,
          at: new Date().toISOString(),
          error: "AuthorizationFailed: raw technical error text xyz",
        },
      ],
    };
    render(<ColdInfraProvisionPanel mailbox={makeMailbox()} initialProvision={provision} />);
    // Technical details are initially hidden (log is also collapsed)
    expect(screen.queryByText(/raw technical error text xyz/)).not.toBeInTheDocument();
    // Open the log first
    fireEvent.click(screen.getByLabelText(/toggle queue log/i));
    // Then open technical details
    fireEvent.click(screen.getByLabelText(/toggle technical details/i));
    expect(screen.getByText(/raw technical error text xyz/)).toBeInTheDocument();
  });

  it("does not render manual provision/stalwart/relay/rotate buttons in any state", () => {
    const states = ["PENDING", "CREATING_RESOURCE_GROUP", "VERIFYING_DOMAIN", "FAILED", "COMPLETED"];
    for (const status of states) {
      const { unmount } = render(
        <ColdInfraProvisionPanel
          mailbox={makeMailbox({ senderUsernameCreated: status === "COMPLETED" })}
          initialProvision={{ ...completedProvision, status }}
        />,
      );
      expect(screen.queryByText(/provision stalwart/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/re-sync to stalwart/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/test relay/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/rotate password/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/provision infrastructure/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/create mailbox on azure/i)).not.toBeInTheDocument();
      unmount();
    }
  });
});

