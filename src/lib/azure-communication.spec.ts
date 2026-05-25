import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// ─── Mock @azure/identity ───────────────────────────────────────────────────

jest.mock("@azure/identity", () => ({
  ClientSecretCredential: jest.fn<any>().mockImplementation(() => ({})),
}));

// ─── Mock @azure/arm-resources ──────────────────────────────────────────────

const mockResourceGroupsCreateOrUpdate = jest.fn<any>();

jest.mock("@azure/arm-resources", () => ({
  ResourceManagementClient: jest.fn<any>().mockImplementation(() => ({
    resourceGroups: { createOrUpdate: mockResourceGroupsCreateOrUpdate },
  })),
}));

// ─── Mock @azure/arm-communication ──────────────────────────────────────────

const mockEmailServicesBeginCreateOrUpdateAndWait = jest.fn<any>();
const mockDomainsBeginCreateOrUpdateAndWait = jest.fn<any>();
const mockDomainsGet = jest.fn<any>();
const mockDomainsBeginInitiateVerificationAndWait = jest.fn<any>();
const mockCommServicesBeginCreateOrUpdateAndWait = jest.fn<any>();
const mockSmtpUsernamesCreateOrUpdate = jest.fn<any>();

jest.mock("@azure/arm-communication", () => ({
  CommunicationServiceManagementClient: jest.fn<any>().mockImplementation(() => ({
    emailServices: {
      beginCreateOrUpdateAndWait: mockEmailServicesBeginCreateOrUpdateAndWait,
    },
    domains: {
      beginCreateOrUpdateAndWait: mockDomainsBeginCreateOrUpdateAndWait,
      get: mockDomainsGet,
      beginInitiateVerificationAndWait:
        mockDomainsBeginInitiateVerificationAndWait,
    },
    communicationServices: {
      beginCreateOrUpdateAndWait: mockCommServicesBeginCreateOrUpdateAndWait,
    },
    smtpUsernames: { createOrUpdate: mockSmtpUsernamesCreateOrUpdate },
  })),
}));

// ─── Mock @azure/arm-authorization ──────────────────────────────────────────

const mockRoleAssignmentsCreate = jest.fn<any>();

jest.mock("@azure/arm-authorization", () => ({
  AuthorizationManagementClient: jest.fn<any>().mockImplementation(() => ({
    roleAssignments: { create: mockRoleAssignmentsCreate },
  })),
}));

// ─── Mock constants ─────────────────────────────────────────────────────────

jest.mock("@/lib/constants", () => ({
  AZURE_SUBSCRIPTION_ID: "sub-123",
  AZURE_TENANT_ID: "tenant-abc",
  AZURE_CLIENT_ID: "client-xyz",
  AZURE_CLIENT_SECRET: "secret-val",
  AZURE_LOCATION: "eastus",
  AZURE_SMTP_ENTRA_APP_ID: "entra-app-id",
  AZURE_SMTP_ENTRA_CLIENT_SECRET: "entra-secret",
  AZURE_SMTP_ENTRA_OBJECT_ID: "entra-object-id",
  AZURE_SMTP_ROLE_DEFINITION_ID: "role-def-id",
}));

// ─── SUT ────────────────────────────────────────────────────────────────────

import {
  hashCustomerId,
  createResourceGroup,
  createEmailCommunicationService,
  addCustomDomain,
  initiateDomainVerification,
  checkDomainVerificationStatus,
  createCommunicationService,
  linkEmailDomainToAcs,
  assignSmtpEntraRole,
  createSmtpUsername,
} from "@/lib/azure-communication";

// ─── Helpers ─────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
});

const CUSTOMER_ID = "clxxxxxxxxxxxxx";
const RG = "coldbirds-rg-clxxxxxxxx"; // will be derived inside functions
const ECS_NAME = `coldbirds-ecs-${hashCustomerId(CUSTOMER_ID)}`;
const ACS_NAME = `coldbirds-acs-${hashCustomerId(CUSTOMER_ID)}`;
const DOMAIN_NAME = "send.example.com";

// ─── hashCustomerId ──────────────────────────────────────────────────────────

describe("hashCustomerId", () => {
  it("returns an 8-character hex string", () => {
    const result = hashCustomerId("abc123");
    expect(result).toMatch(/^[0-9a-f]{8}$/);
  });

  it("is deterministic — same input yields same output", () => {
    expect(hashCustomerId("same-id")).toBe(hashCustomerId("same-id"));
  });

  it("different inputs yield different hashes (collision resistance for short hashes)", () => {
    expect(hashCustomerId("id-one")).not.toBe(hashCustomerId("id-two"));
  });
});

// ─── createResourceGroup ────────────────────────────────────────────────────

describe("createResourceGroup", () => {
  it("calls resourceGroups.createOrUpdate with derived name and returns it", async () => {
    mockResourceGroupsCreateOrUpdate.mockResolvedValue({});

    const result = await createResourceGroup(CUSTOMER_ID);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.resourceGroup).toBe(
        `coldbirds-rg-${hashCustomerId(CUSTOMER_ID)}`
      );
    }
    expect(mockResourceGroupsCreateOrUpdate).toHaveBeenCalledWith(
      `coldbirds-rg-${hashCustomerId(CUSTOMER_ID)}`,
      { location: "eastus" }
    );
  });

  it("returns ok:false when SDK throws", async () => {
    mockResourceGroupsCreateOrUpdate.mockRejectedValue(new Error("Azure error"));

    const result = await createResourceGroup(CUSTOMER_ID);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("Azure error");
  });
});

// ─── createEmailCommunicationService ────────────────────────────────────────

describe("createEmailCommunicationService", () => {
  it("calls emailServices.beginCreateOrUpdateAndWait and returns ecsName + ecsId", async () => {
    mockEmailServicesBeginCreateOrUpdateAndWait.mockResolvedValue({
      id: "/subscriptions/sub-123/resourceGroups/rg/providers/Microsoft.Communication/emailServices/ecs-name",
      name: ECS_NAME,
    });

    const result = await createEmailCommunicationService(RG, CUSTOMER_ID);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.ecsName).toBe(ECS_NAME);
      expect(result.data.ecsId).toBeTruthy();
    }
    expect(mockEmailServicesBeginCreateOrUpdateAndWait).toHaveBeenCalledWith(
      RG,
      ECS_NAME,
      expect.objectContaining({ location: "eastus" })
    );
  });

  it("returns ok:false on failure", async () => {
    mockEmailServicesBeginCreateOrUpdateAndWait.mockRejectedValue(
      new Error("ECS creation failed")
    );
    const result = await createEmailCommunicationService(RG, CUSTOMER_ID);
    expect(result.ok).toBe(false);
  });
});

// ─── addCustomDomain ─────────────────────────────────────────────────────────

describe("addCustomDomain", () => {
  const domainGetResponse = {
    id: "/subscriptions/sub/resourceGroups/rg/providers/Microsoft.Communication/emailServices/ecs/domains/send.example.com",
    name: DOMAIN_NAME,
    verificationRecords: {
      domain: { type: "TXT", name: "@", value: "ms-domain-verification=abc123" },
      dkim: { type: "CNAME", name: "selector1._domainkey", value: "selector1-send-example-com._domainkey.somehost.onmicrosoft.com" },
      dkim2: { type: "CNAME", name: "selector2._domainkey", value: "selector2-send-example-com._domainkey.somehost.onmicrosoft.com" },
    },
  };

  it("creates domain, fetches verification records, and returns them", async () => {
    mockDomainsBeginCreateOrUpdateAndWait.mockResolvedValue({
      id: domainGetResponse.id,
      name: DOMAIN_NAME,
    });
    mockDomainsGet.mockResolvedValue(domainGetResponse);

    const result = await addCustomDomain(RG, ECS_NAME, DOMAIN_NAME);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.azureDomainName).toBe(DOMAIN_NAME);
      expect(result.data.azureDomainId).toBeTruthy();
      expect(result.data.verificationRecords.domainTxtValue).toBe(
        "ms-domain-verification=abc123"
      );
      expect(result.data.verificationRecords.dkim1Name).toBe(
        "selector1._domainkey"
      );
      expect(result.data.verificationRecords.dkim2Name).toBe(
        "selector2._domainkey"
      );
    }
  });

  it("returns ok:false on failure", async () => {
    mockDomainsBeginCreateOrUpdateAndWait.mockRejectedValue(new Error("failed"));
    const result = await addCustomDomain(RG, ECS_NAME, DOMAIN_NAME);
    expect(result.ok).toBe(false);
  });
});

// ─── initiateDomainVerification ──────────────────────────────────────────────

describe("initiateDomainVerification", () => {
  it("initiates Domain, SPF, DKIM, and DKIM2 verifications", async () => {
    mockDomainsBeginInitiateVerificationAndWait.mockResolvedValue({});

    const result = await initiateDomainVerification(RG, ECS_NAME, DOMAIN_NAME);

    expect(result.ok).toBe(true);
    expect(mockDomainsBeginInitiateVerificationAndWait).toHaveBeenCalledTimes(4);
    expect(mockDomainsBeginInitiateVerificationAndWait).toHaveBeenCalledWith(
      RG,
      ECS_NAME,
      DOMAIN_NAME,
      { verificationType: "Domain" }
    );
    expect(mockDomainsBeginInitiateVerificationAndWait).toHaveBeenCalledWith(
      RG,
      ECS_NAME,
      DOMAIN_NAME,
      { verificationType: "SPF" }
    );
    expect(mockDomainsBeginInitiateVerificationAndWait).toHaveBeenCalledWith(
      RG,
      ECS_NAME,
      DOMAIN_NAME,
      { verificationType: "DKIM" }
    );
    expect(mockDomainsBeginInitiateVerificationAndWait).toHaveBeenCalledWith(
      RG,
      ECS_NAME,
      DOMAIN_NAME,
      { verificationType: "DKIM2" }
    );
  });

  it("returns ok:false on failure", async () => {
    mockDomainsBeginInitiateVerificationAndWait.mockRejectedValue(
      new Error("verification initiation failed")
    );
    const result = await initiateDomainVerification(RG, ECS_NAME, DOMAIN_NAME);
    expect(result.ok).toBe(false);
  });
});

// ─── checkDomainVerificationStatus ──────────────────────────────────────────

describe("checkDomainVerificationStatus", () => {
  it("returns verified:true when domain + dkim + dkim2 + spf are all Verified", async () => {
    mockDomainsGet.mockResolvedValue({
      verificationStates: {
        domain: { status: "Verified" },
        spf: { status: "Verified" },
        dkim: { status: "Verified" },
        dkim2: { status: "Verified" },
      },
    });

    const result = await checkDomainVerificationStatus(
      RG,
      ECS_NAME,
      DOMAIN_NAME
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.verified).toBe(true);
  });

  it("returns verified:false when any verification is not yet Verified", async () => {
    mockDomainsGet.mockResolvedValue({
      verificationStates: {
        domain: { status: "Verified" },
        spf: { status: "VerificationInProgress" },
        dkim: { status: "Verified" },
        dkim2: { status: "Verified" },
      },
    });

    const result = await checkDomainVerificationStatus(
      RG,
      ECS_NAME,
      DOMAIN_NAME
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.verified).toBe(false);
  });

  it("returns ok:false on SDK error", async () => {
    mockDomainsGet.mockRejectedValue(new Error("not found"));
    const result = await checkDomainVerificationStatus(
      RG,
      ECS_NAME,
      DOMAIN_NAME
    );
    expect(result.ok).toBe(false);
  });
});

// ─── createCommunicationService ─────────────────────────────────────────────

describe("createCommunicationService", () => {
  it("calls communicationServices.beginCreateOrUpdateAndWait and returns acsName + acsId", async () => {
    mockCommServicesBeginCreateOrUpdateAndWait.mockResolvedValue({
      id: "/subscriptions/sub/resourceGroups/rg/providers/Microsoft.Communication/communicationServices/acs-name",
      name: ACS_NAME,
    });

    const result = await createCommunicationService(RG, CUSTOMER_ID);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.acsName).toBe(ACS_NAME);
      expect(result.data.acsId).toBeTruthy();
    }
    expect(mockCommServicesBeginCreateOrUpdateAndWait).toHaveBeenCalledWith(
      RG,
      ACS_NAME,
      expect.objectContaining({ location: "eastus" })
    );
  });

  it("returns ok:false on failure", async () => {
    mockCommServicesBeginCreateOrUpdateAndWait.mockRejectedValue(
      new Error("ACS creation failed")
    );
    const result = await createCommunicationService(RG, CUSTOMER_ID);
    expect(result.ok).toBe(false);
  });
});

// ─── linkEmailDomainToAcs ────────────────────────────────────────────────────

describe("linkEmailDomainToAcs", () => {
  const ACS_RESOURCE_ID =
    "/subscriptions/sub-123/resourceGroups/rg/providers/Microsoft.Communication/communicationServices/acs-name";
  const DOMAIN_RESOURCE_ID =
    "/subscriptions/sub-123/resourceGroups/rg/providers/Microsoft.Communication/emailServices/ecs/domains/send.example.com";

  it("calls communicationServices.beginCreateOrUpdateAndWait with linkedDomains", async () => {
    mockCommServicesBeginCreateOrUpdateAndWait.mockResolvedValue({});

    const result = await linkEmailDomainToAcs(
      RG,
      ACS_NAME,
      DOMAIN_RESOURCE_ID
    );

    expect(result.ok).toBe(true);
    expect(mockCommServicesBeginCreateOrUpdateAndWait).toHaveBeenCalledWith(
      RG,
      ACS_NAME,
      expect.objectContaining({ linkedDomains: [DOMAIN_RESOURCE_ID] })
    );
  });

  it("returns ok:false on failure", async () => {
    mockCommServicesBeginCreateOrUpdateAndWait.mockRejectedValue(
      new Error("link failed")
    );
    const result = await linkEmailDomainToAcs(RG, ACS_NAME, DOMAIN_RESOURCE_ID);
    expect(result.ok).toBe(false);
  });
});

// ─── assignSmtpEntraRole ─────────────────────────────────────────────────────

describe("assignSmtpEntraRole", () => {
  const ACS_RESOURCE_ID =
    "/subscriptions/sub-123/resourceGroups/rg/providers/Microsoft.Communication/communicationServices/acs";

  it("calls roleAssignments.create with correct scope and principalId", async () => {
    mockRoleAssignmentsCreate.mockResolvedValue({});

    const result = await assignSmtpEntraRole(ACS_RESOURCE_ID);

    expect(result.ok).toBe(true);
    expect(mockRoleAssignmentsCreate).toHaveBeenCalledWith(
      ACS_RESOURCE_ID,
      expect.any(String), // deterministic UUID
      expect.objectContaining({
        principalId: "entra-object-id",
        roleDefinitionId: expect.stringContaining("role-def-id"),
        principalType: "ServicePrincipal",
      })
    );
  });

  it("returns ok:false on failure", async () => {
    mockRoleAssignmentsCreate.mockRejectedValue(new Error("role assignment failed"));
    const result = await assignSmtpEntraRole(ACS_RESOURCE_ID);
    expect(result.ok).toBe(false);
  });
});

// ─── createSmtpUsername ──────────────────────────────────────────────────────

describe("createSmtpUsername", () => {
  it("calls smtpUsernames.createOrUpdate with email address and entra app ID", async () => {
    mockSmtpUsernamesCreateOrUpdate.mockResolvedValue({});

    const result = await createSmtpUsername(
      RG,
      ACS_NAME,
      "user@send.example.com"
    );

    expect(result.ok).toBe(true);
    expect(mockSmtpUsernamesCreateOrUpdate).toHaveBeenCalledWith(
      RG,
      ACS_NAME,
      "user@send.example.com",
      expect.objectContaining({
        username: "user@send.example.com",
        entraApplicationId: "entra-app-id",
        tenantId: "tenant-abc",
      })
    );
  });

  it("returns ok:false on failure", async () => {
    mockSmtpUsernamesCreateOrUpdate.mockRejectedValue(new Error("smtp create failed"));
    const result = await createSmtpUsername(RG, ACS_NAME, "user@example.com");
    expect(result.ok).toBe(false);
  });
});
