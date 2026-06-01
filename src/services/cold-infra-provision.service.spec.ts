import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// ─── Mock repository ──────────────────────────────────────────────────────────

const mockFindColdInfraByDomain = jest.fn<any>();
const mockFindCompletedInfraByCustomer = jest.fn<any>();
const mockCreateColdInfraProvision = jest.fn<any>();
const mockUpdateColdInfraStatus = jest.fn<any>();
const mockAppendStepLog = jest.fn<any>();
const mockMarkColdInfraFailed = jest.fn<any>();
const mockMarkColdInfraCompleted = jest.fn<any>();
const mockCreateSystemMailboxRecords = jest.fn<any>();

jest.mock("@/repositories/cold-infra.repository", () => ({
  findColdInfraByDomain: mockFindColdInfraByDomain,
  findCompletedInfraByCustomer: mockFindCompletedInfraByCustomer,
  createColdInfraProvision: mockCreateColdInfraProvision,
  updateColdInfraStatus: mockUpdateColdInfraStatus,
  appendStepLog: mockAppendStepLog,
  markColdInfraFailed: mockMarkColdInfraFailed,
  markColdInfraCompleted: mockMarkColdInfraCompleted,
  createSystemMailboxRecords: mockCreateSystemMailboxRecords,
}));

// ─── Mock azure-communication ─────────────────────────────────────────────────

const mockCreateResourceGroup = jest.fn<any>();
const mockCreateEmailCommunicationService = jest.fn<any>();
const mockAddCustomDomain = jest.fn<any>();
const mockInitiateDomainVerification = jest.fn<any>();
const mockCheckDomainVerificationStatus = jest.fn<any>();
const mockCreateCommunicationService = jest.fn<any>();
const mockLinkEmailDomainToAcs = jest.fn<any>();
const mockAssignSmtpEntraRole = jest.fn<any>();
const mockCreateSmtpUsername = jest.fn<any>();
const mockCreateSenderUsername = jest.fn<any>();
const mockEnsureProvisionerRole = jest.fn<any>();

jest.mock("@/lib/azure-communication", () => ({
  createResourceGroup: mockCreateResourceGroup,
  createEmailCommunicationService: mockCreateEmailCommunicationService,
  addCustomDomain: mockAddCustomDomain,
  initiateDomainVerification: mockInitiateDomainVerification,
  checkDomainVerificationStatus: mockCheckDomainVerificationStatus,
  createCommunicationService: mockCreateCommunicationService,
  linkEmailDomainToAcs: mockLinkEmailDomainToAcs,
  assignSmtpEntraRole: mockAssignSmtpEntraRole,
  createSmtpUsername: mockCreateSmtpUsername,
  createSenderUsername: mockCreateSenderUsername,
  ensureProvisionerRole: mockEnsureProvisionerRole,
}));

// ─── Mock cloudflare service ──────────────────────────────────────────────────

const mockAddAzureVerificationRecords = jest.fn<any>();
const mockSyncStalwartDnsRecords = jest.fn<any>();

jest.mock("@/services/cloudflare.service", () => ({
  addAzureVerificationRecords: mockAddAzureVerificationRecords,
  syncStalwartDnsRecords: mockSyncStalwartDnsRecords,
}));

// ─── Mock domain repository ────────────────────────────────────────────────

const mockFindDomainCloudflareZoneById = jest.fn<any>();

jest.mock("@/repositories/domain.repository", () => ({
  findDomainCloudflareZoneById: mockFindDomainCloudflareZoneById,
}));

// ─── Mock admin repository ────────────────────────────────────────────────────

const mockFindAdminMailboxById = jest.fn<any>();
const mockUpdateMailboxAdminFields = jest.fn<any>();
const mockUpdateMailboxStatusAdmin = jest.fn<any>();
const mockUpdateMailboxEmailAddress = jest.fn<any>();
const mockMarkMailboxSenderUsernameCreated = jest.fn<any>();
const mockConfirmMailboxAdmin = jest.fn<any>();

jest.mock("@/repositories/admin.repository", () => ({
  findAdminMailboxById: mockFindAdminMailboxById,
  updateMailboxAdminFields: mockUpdateMailboxAdminFields,
  updateMailboxStatusAdmin: mockUpdateMailboxStatusAdmin,
  updateMailboxEmailAddress: mockUpdateMailboxEmailAddress,
  markMailboxSenderUsernameCreated: mockMarkMailboxSenderUsernameCreated,
  confirmMailboxAdmin: mockConfirmMailboxAdmin,
}));

// ─── Mock mailbox repository ──────────────────────────────────────────────────

const mockFindMailboxByEmail = jest.fn<any>();
const mockPurgeDeletedMailboxByEmail = jest.fn<any>();

jest.mock("@/repositories/mailbox.repository", () => ({
  findMailboxByEmail: mockFindMailboxByEmail,
  purgeDeletedMailboxByEmail: mockPurgeDeletedMailboxByEmail,
}));

// ─── Mock constants ───────────────────────────────────────────────────────────

jest.mock("@/lib/constants", () => ({
  AZURE_SMTP_ENTRA_APP_ID: "entra-app-id",
  AZURE_SMTP_ENTRA_CLIENT_SECRET: "entra-smtp-password",
  STALWART_HOST: "mail.coldbirds.com",
  STALWART_IMAP_PORT: 993,
  STALWART_SMTP_PORT: 587,
}));

// ─── Mock stalwart lib ────────────────────────────────────────────────────

const mockCreateStalwartAccount = jest.fn<any>();
const mockEnsureStalwartDomain = jest.fn<any>();
const mockGetStalwartDnsRecords = jest.fn<any>();

jest.mock("@/lib/stalwart", () => ({
  createStalwartAccount: mockCreateStalwartAccount,
  ensureStalwartDomain: mockEnsureStalwartDomain,
  getStalwartDnsRecords: mockGetStalwartDnsRecords,
}));

// ─── SUT ──────────────────────────────────────────────────────────────────────

import {
  advanceProvisionStep,
  provisionColdInfraMailbox,
  autoConfirmProvisionedMailbox,
} from "./cold-infra-provision.service";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  // Role check succeeds by default in all PENDING tests
  mockEnsureProvisionerRole.mockResolvedValue({ ok: true, data: undefined });
  // Domain registration succeeds by default
  mockEnsureStalwartDomain.mockResolvedValue({ ok: true });
  // DNS record fetch succeeds with empty list by default (best-effort, non-blocking)
  mockGetStalwartDnsRecords.mockResolvedValue({ ok: true, records: [] });
  // DNS sync succeeds by default
  mockSyncStalwartDnsRecords.mockResolvedValue({ success: true, data: { verified: true, missing: [] } });
});

const DOMAIN_ID = "dom-1";
const CUST_ID = "cust-abc";

const basePending = {
  id: "prov-1",
  customerId: CUST_ID,
  domainId: DOMAIN_ID,
  status: "PENDING",
  resourceGroup: null,
  ecsName: null,
  ecsId: null,
  acsName: null,
  acsId: null,
  azureDomainName: "send.example.com",
  azureDomainId: null,
  verificationRecords: null,
  stepLog: null,
  errorMessage: null,
  failedStep: null,
};

// ─── advanceProvisionStep ─────────────────────────────────────────────────────

describe("advanceProvisionStep", () => {
  describe("PENDING → CREATING_RESOURCE_GROUP (first domain for customer)", () => {
    it("starts from CREATING_RESOURCE_GROUP when no existing customer infra", async () => {
      mockFindColdInfraByDomain.mockResolvedValue(basePending);
      mockFindCompletedInfraByCustomer.mockResolvedValue(null);
      mockCreateResourceGroup.mockResolvedValue({
        ok: true,
        data: { resourceGroup: "coldbirds-rg-abc" },
      });
      mockUpdateColdInfraStatus.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});

      await advanceProvisionStep(DOMAIN_ID);

      expect(mockCreateResourceGroup).toHaveBeenCalledWith(CUST_ID);
      expect(mockUpdateColdInfraStatus).toHaveBeenCalledWith(
        "prov-1",
        "CREATING_RESOURCE_GROUP",
        expect.objectContaining({ resourceGroup: "coldbirds-rg-abc" })
      );
    });

    it("marks FAILED when createResourceGroup fails", async () => {
      mockFindColdInfraByDomain.mockResolvedValue(basePending);
      mockFindCompletedInfraByCustomer.mockResolvedValue(null);
      mockCreateResourceGroup.mockResolvedValue({
        ok: false,
        error: "quota exceeded",
      });
      mockMarkColdInfraFailed.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});

      await advanceProvisionStep(DOMAIN_ID);

      expect(mockMarkColdInfraFailed).toHaveBeenCalledWith(
        "prov-1",
        "PENDING",
        "quota exceeded"
      );
    });
  });

  describe("PENDING → CREATING_EMAIL_SERVICE (2nd domain reuses existing customer infra)", () => {
    it("skips RG/ECS creation and jumps to CREATING_EMAIL_SERVICE so addCustomDomain is called", async () => {
      mockFindColdInfraByDomain.mockResolvedValue(basePending);
      mockFindCompletedInfraByCustomer.mockResolvedValue({
        id: "prov-0",
        resourceGroup: "coldbirds-rg-abc",
        ecsName: "coldbirds-ecs-abc",
        ecsId: "/sub/rg/ecs/ecs-abc",
        acsName: "coldbirds-acs-abc",
        acsId: "/sub/rg/acs/acs-abc",
      });
      mockUpdateColdInfraStatus.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});

      await advanceProvisionStep(DOMAIN_ID);

      expect(mockCreateResourceGroup).not.toHaveBeenCalled();
      expect(mockCreateEmailCommunicationService).not.toHaveBeenCalled();
      // Must land on CREATING_EMAIL_SERVICE so the next poll calls addCustomDomain
      // before attempting to verify the domain (fixes "Resource Not Found" bug).
      expect(mockUpdateColdInfraStatus).toHaveBeenCalledWith(
        "prov-1",
        "CREATING_EMAIL_SERVICE",
        expect.objectContaining({
          resourceGroup: "coldbirds-rg-abc",
          ecsName: "coldbirds-ecs-abc",
        })
      );
    });
  });

  describe("CREATING_RESOURCE_GROUP → CREATING_EMAIL_SERVICE", () => {
    it("creates ECS and advances status", async () => {
      const provision = {
        ...basePending,
        status: "CREATING_RESOURCE_GROUP",
        resourceGroup: "coldbirds-rg-abc",
      };
      mockFindColdInfraByDomain.mockResolvedValue(provision);
      mockCreateEmailCommunicationService.mockResolvedValue({
        ok: true,
        data: { ecsName: "coldbirds-ecs-abc", ecsId: "/sub/rg/ecs" },
      });
      mockUpdateColdInfraStatus.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});

      await advanceProvisionStep(DOMAIN_ID);

      expect(mockCreateEmailCommunicationService).toHaveBeenCalledWith(
        "coldbirds-rg-abc",
        CUST_ID
      );
      expect(mockUpdateColdInfraStatus).toHaveBeenCalledWith(
        "prov-1",
        "CREATING_EMAIL_SERVICE",
        expect.objectContaining({ ecsName: "coldbirds-ecs-abc" })
      );
    });
  });

  describe("CREATING_EMAIL_SERVICE → ADDING_DOMAIN", () => {
    it("creates domain, gets verification records, adds CF records, initiates verification", async () => {
      const provision = {
        ...basePending,
        status: "CREATING_EMAIL_SERVICE",
        resourceGroup: "rg",
        ecsName: "ecs",
        ecsId: "/ecs",
        azureDomainName: "send.example.com",
      };
      mockFindColdInfraByDomain.mockResolvedValue(provision);
      mockFindDomainCloudflareZoneById.mockResolvedValue("zone-abc");

      const verificationRecords = {
        domainTxtName: "@",
        domainTxtValue: "ms-domain-verification=abc",
        dkim1Name: "sel1._domainkey",
        dkim1Value: "sel1.acme.onmicrosoft.com",
        dkim2Name: "sel2._domainkey",
        dkim2Value: "sel2.acme.onmicrosoft.com",
      };
      mockAddCustomDomain.mockResolvedValue({
        ok: true,
        data: {
          azureDomainName: "send.example.com",
          azureDomainId: "/ecs/domains/send.example.com",
          verificationRecords,
        },
      });
      mockAddAzureVerificationRecords.mockResolvedValue({ success: true });
      mockInitiateDomainVerification.mockResolvedValue({ ok: true, data: undefined });
      mockUpdateColdInfraStatus.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});

      await advanceProvisionStep(DOMAIN_ID);

      expect(mockAddCustomDomain).toHaveBeenCalledWith("rg", "ecs", "send.example.com");
      expect(mockAddAzureVerificationRecords).toHaveBeenCalledWith(
        "zone-abc",
        "send.example.com",
        verificationRecords
      );
      expect(mockInitiateDomainVerification).toHaveBeenCalledWith(
        "rg",
        "ecs",
        "send.example.com"
      );
      expect(mockUpdateColdInfraStatus).toHaveBeenCalledWith(
        "prov-1",
        "ADDING_DOMAIN",
        expect.objectContaining({
          azureDomainId: "/ecs/domains/send.example.com",
        })
      );
    });
  });

  describe("ADDING_DOMAIN → VERIFYING_DOMAIN (polling)", () => {
    it("stays in VERIFYING_DOMAIN when not yet verified", async () => {
      const provision = {
        ...basePending,
        status: "ADDING_DOMAIN",
        resourceGroup: "rg",
        ecsName: "ecs",
        azureDomainName: "send.example.com",
      };
      mockFindColdInfraByDomain.mockResolvedValue(provision);
      mockInitiateDomainVerification.mockResolvedValue({ ok: true, data: undefined });
      mockCheckDomainVerificationStatus.mockResolvedValue({
        ok: true,
        data: {
          verified: false,
          states: { domain: "Pending", spf: "Pending", dkim: "Pending", dkim2: "Pending" },
        },
      });
      mockUpdateColdInfraStatus.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});

      const result = await advanceProvisionStep(DOMAIN_ID);

      expect(result.status).toBe("VERIFYING_DOMAIN");
      // Must re-trigger Azure DNS check on every poll
      expect(mockInitiateDomainVerification).toHaveBeenCalledWith("rg", "ecs", "send.example.com");
      expect(mockCreateCommunicationService).not.toHaveBeenCalled();
    });

    it("advances to CREATING_ACS when verified", async () => {
      const provision = {
        ...basePending,
        status: "ADDING_DOMAIN",
        resourceGroup: "rg",
        ecsName: "ecs",
        azureDomainName: "send.example.com",
      };
      mockFindColdInfraByDomain.mockResolvedValue(provision);
      mockInitiateDomainVerification.mockResolvedValue({ ok: true, data: undefined });
      mockCheckDomainVerificationStatus.mockResolvedValue({
        ok: true,
        data: {
          verified: true,
          states: { domain: "Verified", spf: "Verified", dkim: "Verified", dkim2: "Verified" },
        },
      });
      mockCreateCommunicationService.mockResolvedValue({
        ok: true,
        data: { acsName: "coldbirds-acs-abc", acsId: "/acs" },
      });
      mockUpdateColdInfraStatus.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});

      const result = await advanceProvisionStep(DOMAIN_ID);

      expect(mockInitiateDomainVerification).toHaveBeenCalledWith("rg", "ecs", "send.example.com");
      expect(mockCreateCommunicationService).toHaveBeenCalled();
      expect(result.status).toBe("CREATING_ACS");
    });

    it("stays in VERIFYING_DOMAIN on transient re-initiate failure", async () => {
      const provision = {
        ...basePending,
        status: "VERIFYING_DOMAIN",
        resourceGroup: "rg",
        ecsName: "ecs",
        azureDomainName: "send.example.com",
      };
      mockFindColdInfraByDomain.mockResolvedValue(provision);
      mockInitiateDomainVerification.mockResolvedValue({ ok: false, error: "Throttled" });
      mockUpdateColdInfraStatus.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});

      const result = await advanceProvisionStep(DOMAIN_ID);

      expect(result.status).toBe("VERIFYING_DOMAIN");
      expect(mockCheckDomainVerificationStatus).not.toHaveBeenCalled();
    });
  });

  describe("CREATING_ACS → LINKING_DOMAIN", () => {
    it("links email domain to ACS", async () => {
      const provision = {
        ...basePending,
        status: "CREATING_ACS",
        resourceGroup: "rg",
        acsName: "acs",
        azureDomainId: "/ecs/domains/send.example.com",
      };
      mockFindColdInfraByDomain.mockResolvedValue(provision);
      mockLinkEmailDomainToAcs.mockResolvedValue({ ok: true, data: undefined });
      mockUpdateColdInfraStatus.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});

      await advanceProvisionStep(DOMAIN_ID);

      expect(mockLinkEmailDomainToAcs).toHaveBeenCalledWith(
        "rg",
        "acs",
        "/ecs/domains/send.example.com"
      );
      expect(mockUpdateColdInfraStatus).toHaveBeenCalledWith(
        "prov-1",
        "LINKING_DOMAIN",
        undefined
      );
    });
  });

  describe("LINKING_DOMAIN → ASSIGNING_ROLE", () => {
    it("assigns SMTP Entra role", async () => {
      const provision = {
        ...basePending,
        status: "LINKING_DOMAIN",
        acsId: "/sub/rg/acs/acs-name",
      };
      mockFindColdInfraByDomain.mockResolvedValue(provision);
      mockAssignSmtpEntraRole.mockResolvedValue({ ok: true, data: undefined });
      mockUpdateColdInfraStatus.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});

      await advanceProvisionStep(DOMAIN_ID);

      expect(mockAssignSmtpEntraRole).toHaveBeenCalledWith("/sub/rg/acs/acs-name");
      expect(mockUpdateColdInfraStatus).toHaveBeenCalledWith(
        "prov-1",
        "ASSIGNING_ROLE",
        undefined
      );
    });
  });

  describe("ASSIGNING_ROLE → COMPLETED", () => {
    it("marks provision as COMPLETED and calls createSystemMailboxRecords", async () => {
      const provision = {
        ...basePending,
        status: "ASSIGNING_ROLE",
        acsId: "/acs",
        systemMailboxesCreated: false,
      };
      mockFindColdInfraByDomain.mockResolvedValue(provision);
      mockMarkColdInfraCompleted.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});
      mockCreateSystemMailboxRecords.mockResolvedValue({ createdCount: 3, skippedCount: 0 });

      const result = await advanceProvisionStep(DOMAIN_ID);

      expect(mockMarkColdInfraCompleted).toHaveBeenCalledWith("prov-1");
      expect(mockCreateSystemMailboxRecords).toHaveBeenCalledWith({
        provisionId: "prov-1",
        customerId: CUST_ID,
        domainId: DOMAIN_ID,
        domainName: "send.example.com",
      });
      expect(result.status).toBe("COMPLETED");
    });

    it("skips createSystemMailboxRecords when already created", async () => {
      const provision = {
        ...basePending,
        status: "ASSIGNING_ROLE",
        acsId: "/acs",
        systemMailboxesCreated: true,
      };
      mockFindColdInfraByDomain.mockResolvedValue(provision);
      mockMarkColdInfraCompleted.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});

      const result = await advanceProvisionStep(DOMAIN_ID);

      expect(mockCreateSystemMailboxRecords).not.toHaveBeenCalled();
      expect(result.status).toBe("COMPLETED");
    });

    it("swallows errors from createSystemMailboxRecords (provision still COMPLETED)", async () => {
      const provision = {
        ...basePending,
        status: "ASSIGNING_ROLE",
        acsId: "/acs",
        systemMailboxesCreated: false,
      };
      mockFindColdInfraByDomain.mockResolvedValue(provision);
      mockMarkColdInfraCompleted.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});
      mockCreateSystemMailboxRecords.mockRejectedValue(new Error("DB exploded"));

      const result = await advanceProvisionStep(DOMAIN_ID);

      expect(mockMarkColdInfraCompleted).toHaveBeenCalledWith("prov-1");
      expect(result.status).toBe("COMPLETED");
    });
  });

  describe("FAILED → retry specific failed step (not restart from PENDING)", () => {
    it("restores to failedStep status and retries that step directly", async () => {
      // Simulate a record that failed during LINKING_DOMAIN (failedStep = "LINKING_DOMAIN")
      const failedProvision = {
        ...{ id: "prov-1", domainId: "dom-1", customerId: "cust-1", status: "FAILED",
          resourceGroup: "rg-1", ecsName: "ecs-1", ecsId: "/ecs-1",
          acsName: "acs-1", acsId: "/acs-1", azureDomainName: "send.example.com",
          azureDomainId: "dom-az-1", verificationRecords: null, stepLog: null,
          errorMessage: "Transient API error" },
        failedStep: "LINKING_DOMAIN",
      };
      mockFindColdInfraByDomain.mockResolvedValue(failedProvision);
      mockUpdateColdInfraStatus.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});
      // stepLinkingDomain calls assignSmtpEntraRole — succeed this time
      mockAssignSmtpEntraRole.mockResolvedValue({ ok: true });

      const result = await advanceProvisionStep(DOMAIN_ID);

      // Must restore to LINKING_DOMAIN (not PENDING)
      expect(mockUpdateColdInfraStatus).toHaveBeenCalledWith(
        "prov-1",
        "LINKING_DOMAIN",
        expect.objectContaining({ errorMessage: null, failedStep: null }),
      );
      // Must attempt the step (assignSmtpEntraRole is called by stepLinkingDomain)
      expect(mockAssignSmtpEntraRole).toHaveBeenCalled();
      // Must advance past LINKING_DOMAIN, not return PENDING
      expect(result.status).toBe("ASSIGNING_ROLE");
    });

    it("falls back to PENDING when failedStep is null", async () => {
      const failedProvision = {
        id: "prov-1", domainId: "dom-1", customerId: "cust-1", status: "FAILED",
        resourceGroup: null, ecsName: null, ecsId: null, acsName: null, acsId: null,
        azureDomainName: "send.example.com", azureDomainId: null,
        verificationRecords: null, stepLog: null,
        errorMessage: "unknown", failedStep: null,
      };
      mockFindColdInfraByDomain.mockResolvedValue(failedProvision);
      mockUpdateColdInfraStatus.mockResolvedValue({});
      mockAppendStepLog.mockResolvedValue({});
      mockFindCompletedInfraByCustomer.mockResolvedValue(null);
      mockEnsureProvisionerRole.mockResolvedValue({ ok: true });
      mockCreateResourceGroup.mockResolvedValue({ ok: true, data: { resourceGroup: "rg-1" } });

      const result = await advanceProvisionStep(DOMAIN_ID);

      // Falls back to PENDING → stepPending runs
      expect(mockUpdateColdInfraStatus).toHaveBeenCalledWith(
        "prov-1",
        "PENDING",
        expect.objectContaining({ errorMessage: null, failedStep: null }),
      );
      expect(result.status).toBe("CREATING_RESOURCE_GROUP");
    });
  });

  it("throws when no provision record found", async () => {
    mockFindColdInfraByDomain.mockResolvedValue(null);

    await expect(advanceProvisionStep(DOMAIN_ID)).rejects.toThrow(
      "No provision record found"
    );
  });
});

// ─── provisionColdInfraMailbox ────────────────────────────────────────────────

describe("provisionColdInfraMailbox", () => {
  it("creates SMTP username and sender username, updates mailbox credentials", async () => {
    mockFindColdInfraByDomain.mockResolvedValue({
      ...basePending,
      status: "COMPLETED",
      resourceGroup: "rg",
      ecsName: "ecs",
      acsName: "acs",
      azureDomainName: "send.example.com",
    });
    mockFindAdminMailboxById.mockResolvedValue({
      id: "mbx-1",
      emailAddress: "user@send.example.com",
      password: null,
      domain: { id: DOMAIN_ID },
      status: "PENDING",
      virtualProfile: { firstName: "Nikunj", lastName: "Soni" },
    });
    mockCreateSmtpUsername.mockResolvedValue({ ok: true, data: undefined });
    mockCreateSenderUsername.mockResolvedValue({ ok: true, data: undefined });
    mockMarkMailboxSenderUsernameCreated.mockResolvedValue({});
    mockCreateStalwartAccount.mockResolvedValue({ ok: true });
    mockUpdateMailboxAdminFields.mockResolvedValue({});
    mockUpdateMailboxStatusAdmin.mockResolvedValue({});

    await provisionColdInfraMailbox("mbx-1");

    expect(mockCreateSmtpUsername).toHaveBeenCalledWith(
      "rg",
      "acs",
      "user@send.example.com"
    );
    expect(mockCreateSenderUsername).toHaveBeenCalledWith(
      "rg",
      "ecs",
      "send.example.com",
      "user@send.example.com",
      "Nikunj Soni"
    );
    expect(mockMarkMailboxSenderUsernameCreated).toHaveBeenCalledWith(
      "mbx-1"
    );
    expect(mockCreateStalwartAccount).toHaveBeenCalledWith(
      "user@send.example.com",
      expect.any(String)
    );
    expect(mockUpdateMailboxAdminFields).toHaveBeenCalledWith(
      "mbx-1",
      expect.objectContaining({
        smtpHost: "mail.coldbirds.com",
        smtpPort: 587,
        smtpUsername: "user@send.example.com",
        smtpPassword: expect.any(String),
        imapHost: "mail.coldbirds.com",
        imapPort: 993,
        imapUsername: "user@send.example.com",
      })
    );
    expect(mockUpdateMailboxStatusAdmin).toHaveBeenCalledWith("mbx-1", "CREATED");
  });

  it("throws when SmtpUsername is globally reserved (username not available)", async () => {
    mockFindAdminMailboxById.mockResolvedValue({
      id: "mbx-1",
      emailAddress: "user@send.example.com",
      domain: { id: DOMAIN_ID },
      virtualProfile: null,
    });
    mockFindColdInfraByDomain.mockResolvedValue({
      ...basePending,
      status: "COMPLETED",
      resourceGroup: "rg",
      ecsName: "ecs",
      acsName: "acs",
      azureDomainName: "send.example.com",
    });
    mockCreateSmtpUsername.mockResolvedValue({
      ok: false,
      error: "The username is not available.",
    });

    await expect(provisionColdInfraMailbox("mbx-1")).rejects.toThrow(
      "Failed to create SMTP username"
    );
  });

  it("throws when provision is not COMPLETED", async () => {
    mockFindAdminMailboxById.mockResolvedValue({
      id: "mbx-1",
      emailAddress: "user@send.example.com",
      domain: { id: DOMAIN_ID },
    });
    mockFindColdInfraByDomain.mockResolvedValue({
      ...basePending,
      status: "CREATING_ACS",
    });

    await expect(provisionColdInfraMailbox("mbx-1")).rejects.toThrow(
      "not completed"
    );
  });

  it("throws when mailbox not found", async () => {
    mockFindAdminMailboxById.mockResolvedValue(null);

    await expect(provisionColdInfraMailbox("mbx-404")).rejects.toThrow();
  });

  describe("ARM-safe email rename", () => {
    const completedProvision = {
      ...basePending,
      status: "COMPLETED",
      resourceGroup: "rg",
      ecsName: "ecs",
      acsName: "acs",
      azureDomainName: "send.example.com",
    };

    it("skips rename when email is already ARM-safe", async () => {
      mockFindAdminMailboxById.mockResolvedValue({
        id: "mbx-1",
        emailAddress: "user@send.example.com",
        domain: { id: DOMAIN_ID },
        virtualProfile: { firstName: "User", lastName: "Test" },
      });
      mockFindColdInfraByDomain.mockResolvedValue(completedProvision);
      mockCreateSmtpUsername.mockResolvedValue({ ok: true, data: undefined });
      mockCreateSenderUsername.mockResolvedValue({ ok: true, data: undefined });
      mockMarkMailboxSenderUsernameCreated.mockResolvedValue({});
      mockUpdateMailboxAdminFields.mockResolvedValue({});
      mockUpdateMailboxStatusAdmin.mockResolvedValue({});

      await provisionColdInfraMailbox("mbx-1");

      expect(mockUpdateMailboxEmailAddress).not.toHaveBeenCalled();
      expect(mockCreateSmtpUsername).toHaveBeenCalledWith("rg", "acs", "user@send.example.com");
    });

    it("renames email with dot to ARM-safe address", async () => {
      mockFindAdminMailboxById.mockResolvedValue({
        id: "mbx-1",
        emailAddress: "nick.saa@send.example.com",
        domain: { id: DOMAIN_ID },
        virtualProfile: { firstName: "Nick", lastName: "Saa" },
      });
      mockFindColdInfraByDomain.mockResolvedValue(completedProvision);
      mockFindMailboxByEmail.mockResolvedValue(null);
      mockUpdateMailboxEmailAddress.mockResolvedValue({});
      mockCreateSmtpUsername.mockResolvedValue({ ok: true, data: undefined });
      mockCreateSenderUsername.mockResolvedValue({ ok: true, data: undefined });
      mockMarkMailboxSenderUsernameCreated.mockResolvedValue({});
      mockUpdateMailboxAdminFields.mockResolvedValue({});
      mockUpdateMailboxStatusAdmin.mockResolvedValue({});

      await provisionColdInfraMailbox("mbx-1");

      expect(mockUpdateMailboxEmailAddress).toHaveBeenCalledWith("mbx-1", "nick-saa@send.example.com");
      expect(mockCreateSmtpUsername).toHaveBeenCalledWith("rg", "acs", "nick-saa@send.example.com");
      expect(mockUpdateMailboxAdminFields).toHaveBeenCalledWith(
        "mbx-1",
        expect.objectContaining({ smtpUsername: "nick-saa@send.example.com" })
      );
    });

    it("throws when ARM-safe address is taken by an active mailbox", async () => {
      mockFindAdminMailboxById.mockResolvedValue({
        id: "mbx-1",
        emailAddress: "nick.saa@send.example.com",
        domain: { id: DOMAIN_ID },
      });
      mockFindColdInfraByDomain.mockResolvedValue(completedProvision);
      mockFindMailboxByEmail.mockResolvedValue({ id: "mbx-other", deletedAt: null });

      await expect(provisionColdInfraMailbox("mbx-1")).rejects.toThrow("already taken");

      expect(mockUpdateMailboxEmailAddress).not.toHaveBeenCalled();
    });

    it("purges soft-deleted tombstone then renames", async () => {
      mockFindAdminMailboxById.mockResolvedValue({
        id: "mbx-1",
        emailAddress: "nick.saa@send.example.com",
        domain: { id: DOMAIN_ID },
        virtualProfile: { firstName: "Nick", lastName: "Dead" },
      });
      mockFindColdInfraByDomain.mockResolvedValue(completedProvision);
      mockFindMailboxByEmail.mockResolvedValue({ id: "mbx-dead", deletedAt: new Date() });
      mockPurgeDeletedMailboxByEmail.mockResolvedValue({});
      mockUpdateMailboxEmailAddress.mockResolvedValue({});
      mockCreateSmtpUsername.mockResolvedValue({ ok: true, data: undefined });
      mockCreateSenderUsername.mockResolvedValue({ ok: true, data: undefined });
      mockMarkMailboxSenderUsernameCreated.mockResolvedValue({});
      mockUpdateMailboxAdminFields.mockResolvedValue({});
      mockUpdateMailboxStatusAdmin.mockResolvedValue({});

      await provisionColdInfraMailbox("mbx-1");

      expect(mockPurgeDeletedMailboxByEmail).toHaveBeenCalledWith("nick-saa@send.example.com");
      expect(mockUpdateMailboxEmailAddress).toHaveBeenCalledWith("mbx-1", "nick-saa@send.example.com");
    });

    it("throws when local part is empty after ARM sanitisation", async () => {
      mockFindAdminMailboxById.mockResolvedValue({
        id: "mbx-1",
        emailAddress: "...@send.example.com",
        domain: { id: DOMAIN_ID },
      });
      mockFindColdInfraByDomain.mockResolvedValue(completedProvision);

      await expect(provisionColdInfraMailbox("mbx-1")).rejects.toThrow("reduces to empty");
    });
  });

  // ─── 409 conflict dictionary rename ───────────────────────────────────────

  describe("409 conflict dictionary rename", () => {
    const completedProvision = {
      ...basePending,
      status: "COMPLETED",
      resourceGroup: "rg",
      ecsName: "ecs",
      acsName: "acs",
      azureDomainName: "send.example.com",
    };

    function setupBase() {
      mockFindAdminMailboxById.mockResolvedValue({
        id: "mbx-1",
        emailAddress: "user@send.example.com",
        password: null,
        domain: { id: DOMAIN_ID },
        virtualProfile: null,
      });
      mockFindColdInfraByDomain.mockResolvedValue(completedProvision);
      mockCreateSenderUsername.mockResolvedValue({ ok: true, data: undefined });
      mockMarkMailboxSenderUsernameCreated.mockResolvedValue({});
      mockUpdateMailboxAdminFields.mockResolvedValue({});
      mockUpdateMailboxStatusAdmin.mockResolvedValue({});
      mockCreateStalwartAccount.mockResolvedValue({ ok: true });
      mockUpdateMailboxEmailAddress.mockResolvedValue({});
    }

    it("renames with first available prefix when SmtpUsername is globally reserved", async () => {
      setupBase();
      // Initial call → 409 conflict; retry with first prefix ("hello") → ok
      mockCreateSmtpUsername
        .mockResolvedValueOnce({ ok: false, error: "The username is not available." })
        .mockResolvedValue({ ok: true, data: undefined });
      mockFindMailboxByEmail.mockResolvedValue(null); // no collisions

      await provisionColdInfraMailbox("mbx-1");

      expect(mockUpdateMailboxEmailAddress).toHaveBeenCalledWith("mbx-1", "hello-user@send.example.com");
      // Subsequent steps use the renamed address
      expect(mockCreateSenderUsername).toHaveBeenCalledWith(
        "rg", "ecs", "send.example.com", "hello-user@send.example.com", undefined
      );
    });

    it("skips prefix if already taken by an active mailbox and uses the next one", async () => {
      setupBase();
      mockCreateSmtpUsername
        .mockResolvedValueOnce({ ok: false, error: "The username is not available." })
        .mockResolvedValue({ ok: true, data: undefined });
      // "hello-user" is taken; "book-user" is free
      mockFindMailboxByEmail
        .mockResolvedValueOnce({ id: "other", deletedAt: null })
        .mockResolvedValue(null);

      await provisionColdInfraMailbox("mbx-1");

      expect(mockUpdateMailboxEmailAddress).toHaveBeenCalledWith("mbx-1", "book-user@send.example.com");
    });

    it("throws when all dictionary prefixes are exhausted", async () => {
      setupBase();
      // All createSmtpUsername calls fail
      mockCreateSmtpUsername.mockResolvedValue({ ok: false, error: "The username is not available." });
      mockFindMailboxByEmail.mockResolvedValue(null);

      await expect(provisionColdInfraMailbox("mbx-1")).rejects.toThrow(
        "dictionary prefixes exhausted"
      );
    });
  });

  // ─── Stalwart integration ──────────────────────────────────────────────────

  describe("Stalwart account creation", () => {
    const completedProvision = {
      ...basePending,
      status: "COMPLETED",
      resourceGroup: "rg",
      ecsName: "ecs",
      acsName: "acs",
      azureDomainName: "send.example.com",
    };

    function setupHappyPath(password: string | null = null) {
      mockFindColdInfraByDomain.mockResolvedValue(completedProvision);
      mockFindAdminMailboxById.mockResolvedValue({
        id: "mbx-1",
        emailAddress: "user@send.example.com",
        password,
        domain: { id: DOMAIN_ID },
        virtualProfile: null,
      });
      mockCreateSmtpUsername.mockResolvedValue({ ok: true, data: undefined });
      mockCreateSenderUsername.mockResolvedValue({ ok: true, data: undefined });
      mockMarkMailboxSenderUsernameCreated.mockResolvedValue({});
      mockUpdateMailboxAdminFields.mockResolvedValue({});
      mockUpdateMailboxStatusAdmin.mockResolvedValue({});
    }

    it("uses user-entered password (mailbox.password) as Stalwart credential", async () => {
      setupHappyPath("user-requested-pw");
      mockCreateStalwartAccount.mockResolvedValue({ ok: true });

      await provisionColdInfraMailbox("mbx-1");

      expect(mockEnsureStalwartDomain).toHaveBeenCalledWith("send.example.com");
      expect(mockCreateStalwartAccount).toHaveBeenCalledWith(
        "user@send.example.com",
        "user-requested-pw",
      );
    });

    it("falls back to random hex password when password is null", async () => {
      setupHappyPath(null);
      mockCreateStalwartAccount.mockResolvedValue({ ok: true });

      await provisionColdInfraMailbox("mbx-1");

      expect(mockCreateStalwartAccount).toHaveBeenCalledWith(
        "user@send.example.com",
        expect.stringMatching(/^[0-9a-f]{32}$/),
      );
    });

    it("does not write imapPassword to updateMailboxAdminFields", async () => {
      setupHappyPath("some-pw");
      mockCreateStalwartAccount.mockResolvedValue({ ok: true });

      await provisionColdInfraMailbox("mbx-1");

      expect(mockUpdateMailboxAdminFields).toHaveBeenCalledWith(
        "mbx-1",
        expect.not.objectContaining({ imapPassword: expect.anything() }),
      );
    });

    it("throws when Stalwart account creation fails", async () => {
      setupHappyPath();
      mockCreateStalwartAccount.mockResolvedValue({
        ok: false,
        error: "Stalwart is down",
      });

      await expect(provisionColdInfraMailbox("mbx-1")).rejects.toThrow(
        "Failed to create Stalwart account: Stalwart is down",
      );
    });

    it("throws when Stalwart domain registration fails", async () => {
      setupHappyPath();
      mockEnsureStalwartDomain.mockResolvedValue({ ok: false, error: "JMAP unreachable" });

      await expect(provisionColdInfraMailbox("mbx-1")).rejects.toThrow(
        "Failed to register domain in Stalwart: JMAP unreachable",
      );
      expect(mockCreateStalwartAccount).not.toHaveBeenCalled();
    });

    it("does NOT call updateMailboxAdminFields when Stalwart step fails", async () => {
      setupHappyPath();
      mockCreateStalwartAccount.mockResolvedValue({ ok: false, error: "oops" });

      await expect(provisionColdInfraMailbox("mbx-1")).rejects.toThrow();
      expect(mockUpdateMailboxAdminFields).not.toHaveBeenCalled();
    });
  });
});

// ─── autoConfirmProvisionedMailbox ────────────────────────────────────────────

describe("autoConfirmProvisionedMailbox", () => {
  const provisionedMailbox = {
    id: "mbx-1",
    emailAddress: "alice@example.com",
    smtpHost: "mail.coldbirds.com",
    smtpPort: 587,
    smtpUsername: "alice@example.com",
    smtpPassword: "pw-smtp",
    imapHost: "mail.coldbirds.com",
    imapPort: 993,
    imapUsername: "alice@example.com",
  };

  function setupHappyAutoConfirm() {
    // provisionColdInfraMailbox happy path (minimal)
    const provision = {
      id: "prov-1", customerId: "cust-1", domainId: "dom-1",
      status: "COMPLETED",
      resourceGroup: "rg", ecsName: "ecs", ecsId: "/ecs",
      acsName: "acs", acsId: "/acs",
      azureDomainName: "example.com", azureDomainId: "/dom",
    };
    mockFindAdminMailboxById
      .mockResolvedValueOnce({
        id: "mbx-1",
        emailAddress: "alice@example.com",
        domain: { id: "dom-1" },
        password: null,
        virtualProfile: null,
        senderUsernameCreated: false,
      })
      .mockResolvedValueOnce(provisionedMailbox); // second call after provision
    jest.mock("@/repositories/cold-infra.repository", () => ({
      findColdInfraByDomain: jest.fn<any>().mockResolvedValue(provision),
    }), { virtual: true });
    mockEnsureProvisionerRole.mockResolvedValue({ ok: true, data: undefined });
    mockEnsureStalwartDomain.mockResolvedValue({ ok: true });
  }

  it("calls confirmMailboxAdmin with creds from re-fetched mailbox", async () => {
    const provision = {
      id: "prov-1", customerId: "cust-1", domainId: "dom-1",
      status: "COMPLETED",
      resourceGroup: "rg", ecsName: "ecs", ecsId: "/ecs",
      acsName: "acs", acsId: "/acs",
      azureDomainName: "example.com", azureDomainId: "/dom",
    };

    // First findAdminMailboxById for provisionColdInfraMailbox
    mockFindAdminMailboxById
      .mockResolvedValueOnce({
        id: "mbx-1",
        emailAddress: "alice@example.com",
        domain: { id: "dom-1" },
        password: "user-pw",
        virtualProfile: null,
        senderUsernameCreated: false,
      })
      // Second call in autoConfirmProvisionedMailbox after provision
      .mockResolvedValueOnce(provisionedMailbox);

    // Mock cold-infra repo inline
    const { findColdInfraByDomain: mockFindColdInfraByDomain } = jest.requireMock(
      "@/repositories/cold-infra.repository"
    ) as { findColdInfraByDomain: jest.Mock<any> };
    mockFindColdInfraByDomain.mockResolvedValue(provision);

    const { createSmtpUsername: mockSU, createSenderUsername: mockSender } =
      jest.requireMock("@/lib/azure-communication") as Record<string, jest.Mock<any>>;
    mockSU.mockResolvedValue({ ok: true });
    mockSender.mockResolvedValue({ ok: true });
    mockEnsureStalwartDomain.mockResolvedValue({ ok: true });
    const { createStalwartAccount: mockSA } = jest.requireMock("@/lib/stalwart") as Record<string, jest.Mock<any>>;
    mockSA.mockResolvedValue({ ok: true });
    mockUpdateMailboxAdminFields.mockResolvedValue(undefined);
    mockUpdateMailboxStatusAdmin.mockResolvedValue(undefined);
    mockConfirmMailboxAdmin.mockResolvedValue(undefined);

    await autoConfirmProvisionedMailbox("mbx-1");

    expect(mockConfirmMailboxAdmin).toHaveBeenCalledWith("mbx-1", {
      smtpHost: provisionedMailbox.smtpHost,
      smtpPort: provisionedMailbox.smtpPort,
      smtpUsername: provisionedMailbox.smtpUsername,
      smtpPassword: provisionedMailbox.smtpPassword,
      imapHost: provisionedMailbox.imapHost,
      imapPort: provisionedMailbox.imapPort,
      imapUsername: provisionedMailbox.imapUsername,
    });
  });

  it("throws when re-fetched mailbox is null", async () => {
    const provision = {
      id: "prov-1", customerId: "cust-1", domainId: "dom-1",
      status: "COMPLETED",
      resourceGroup: "rg", ecsName: "ecs", ecsId: "/ecs",
      acsName: "acs", acsId: "/acs",
      azureDomainName: "example.com", azureDomainId: "/dom",
    };

    mockFindAdminMailboxById
      .mockResolvedValueOnce({
        id: "mbx-1",
        emailAddress: "alice@example.com",
        domain: { id: "dom-1" },
        password: null,
        virtualProfile: null,
        senderUsernameCreated: false,
      })
      .mockResolvedValueOnce(null);

    const { findColdInfraByDomain: mockFindColdInfraByDomain } = jest.requireMock(
      "@/repositories/cold-infra.repository"
    ) as { findColdInfraByDomain: jest.Mock<any> };
    mockFindColdInfraByDomain.mockResolvedValue(provision);

    const { createSmtpUsername: mockSU, createSenderUsername: mockSender } =
      jest.requireMock("@/lib/azure-communication") as Record<string, jest.Mock<any>>;
    mockSU.mockResolvedValue({ ok: true });
    mockSender.mockResolvedValue({ ok: true });
    mockEnsureStalwartDomain.mockResolvedValue({ ok: true });
    const { createStalwartAccount: mockSA } = jest.requireMock("@/lib/stalwart") as Record<string, jest.Mock<any>>;
    mockSA.mockResolvedValue({ ok: true });
    mockUpdateMailboxAdminFields.mockResolvedValue(undefined);
    mockUpdateMailboxStatusAdmin.mockResolvedValue(undefined);

    await expect(autoConfirmProvisionedMailbox("mbx-1")).rejects.toThrow(
      "not found after provisioning"
    );
  });
});
