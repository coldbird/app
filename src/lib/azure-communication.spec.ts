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
const mockEmailServicesGet = jest.fn<any>();
const mockDomainsBeginCreateOrUpdateAndWait = jest.fn<any>();
const mockDomainsGet = jest.fn<any>();
const mockDomainsBeginInitiateVerificationAndWait = jest.fn<any>();
const mockCommServicesBeginCreateOrUpdateAndWait = jest.fn<any>();
const mockCommServicesGet = jest.fn<any>();
const mockSmtpUsernamesCreateOrUpdate = jest.fn<any>();
const mockSmtpUsernamesGet = jest.fn<any>();
const mockSmtpUsernamesDelete = jest.fn<any>();
const mockSmtpUsernamesList = jest.fn<any>();
const mockSenderUsernamesCreateOrUpdate = jest.fn<any>();

jest.mock("@azure/arm-communication", () => ({
  CommunicationServiceManagementClient: jest.fn<any>().mockImplementation(() => ({
    emailServices: {
      beginCreateOrUpdateAndWait: mockEmailServicesBeginCreateOrUpdateAndWait,
      get: mockEmailServicesGet,
    },
    domains: {
      beginCreateOrUpdateAndWait: mockDomainsBeginCreateOrUpdateAndWait,
      get: mockDomainsGet,
      beginInitiateVerificationAndWait:
        mockDomainsBeginInitiateVerificationAndWait,
    },
    communicationServices: {
      beginCreateOrUpdateAndWait: mockCommServicesBeginCreateOrUpdateAndWait,
      get: mockCommServicesGet,
    },
    smtpUsernames: {
      createOrUpdate: mockSmtpUsernamesCreateOrUpdate,
      get: mockSmtpUsernamesGet,
      delete: mockSmtpUsernamesDelete,
      list: mockSmtpUsernamesList,
    },
    senderUsernames: { createOrUpdate: mockSenderUsernamesCreateOrUpdate },
  })),
}));

// ─── Mock @azure/arm-authorization ──────────────────────────────────────────

const mockRoleAssignmentsCreate = jest.fn<any>();
const mockRoleAssignmentsGet = jest.fn<any>();

jest.mock("@azure/arm-authorization", () => ({
  AuthorizationManagementClient: jest.fn<any>().mockImplementation(() => ({
    roleAssignments: { create: mockRoleAssignmentsCreate, get: mockRoleAssignmentsGet },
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
  createSenderUsername,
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
  it("returns ok:true when ECS already exists with Succeeded state", async () => {
    mockEmailServicesGet.mockResolvedValue({
      provisioningState: "Succeeded",
      id: "/subscriptions/sub-123/resourceGroups/rg/providers/Microsoft.Communication/emailServices/ecs-name",
      name: ECS_NAME,
    });

    const result = await createEmailCommunicationService(RG, CUSTOMER_ID);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.ecsName).toBe(ECS_NAME);
      expect(result.data.ecsId).toBeTruthy();
    }
  });

  it("returns ok:false on failure", async () => {
    mockEmailServicesGet.mockReset(); // clear Succeeded state from happy-path test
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
    mockDomainsGet.mockResolvedValue({
      provisioningState: "Succeeded",
      ...domainGetResponse,
    });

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
    mockDomainsGet.mockReset(); // clear Succeeded state from happy-path test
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
  it("returns ok:true when ACS already exists with Succeeded state", async () => {
    mockCommServicesGet.mockResolvedValue({
      provisioningState: "Succeeded",
      id: "/subscriptions/sub/resourceGroups/rg/providers/Microsoft.Communication/communicationServices/acs-name",
      name: ACS_NAME,
    });

    const result = await createCommunicationService(RG, CUSTOMER_ID);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.acsName).toBe(ACS_NAME);
      expect(result.data.acsId).toBeTruthy();
    }
  });

  it("returns ok:false on failure", async () => {
    mockCommServicesGet.mockReset(); // clear Succeeded state from happy-path test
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

  it("returns ok:true when domain is already linked", async () => {
    mockCommServicesGet.mockResolvedValue({
      provisioningState: "Succeeded",
      linkedDomains: [DOMAIN_RESOURCE_ID],
    });

    const result = await linkEmailDomainToAcs(
      RG,
      ACS_NAME,
      DOMAIN_RESOURCE_ID
    );

    expect(result.ok).toBe(true);
  });

  it("returns ok:false on failure", async () => {
    mockCommServicesGet.mockReset(); // clear Succeeded/linked state from happy-path test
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

  it("returns ok:false early when AZURE_SMTP_ENTRA_OBJECT_ID is not configured", async () => {
    const constants = jest.requireMock("@/lib/constants") as Record<string, string>;
    const original = constants.AZURE_SMTP_ENTRA_OBJECT_ID;
    constants.AZURE_SMTP_ENTRA_OBJECT_ID = "";

    const result = await assignSmtpEntraRole(ACS_RESOURCE_ID);

    constants.AZURE_SMTP_ENTRA_OBJECT_ID = original;
    expect(result.ok).toBe(false);
    expect((result as { ok: false; error: string }).error).toContain("AZURE_SMTP_ENTRA_OBJECT_ID");
    expect(mockRoleAssignmentsCreate).not.toHaveBeenCalled();
  });

  it("calls roleAssignments.create with correct scope and principalId", async () => {
    mockRoleAssignmentsGet.mockRejectedValue(new Error("RoleAssignmentNotFound"));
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

  it("skips create when assignment already exists (check-before-create)", async () => {
    mockRoleAssignmentsGet.mockResolvedValue({ id: "existing-assignment" });

    const result = await assignSmtpEntraRole(ACS_RESOURCE_ID);

    expect(result.ok).toBe(true);
    expect(mockRoleAssignmentsCreate).not.toHaveBeenCalled();
  });

  it("treats HTTP 400 'The request was incorrectly formatted.' as success when a subsequent GET confirms the assignment exists", async () => {
    // First GET (check-before-create) misses — pretend the listing was stale
    // Then create returns the cryptic 400
    // Then the recovery GET finds the assignment — bypass succeeds
    mockRoleAssignmentsGet
      .mockRejectedValueOnce(new Error("RoleAssignmentNotFound"))
      .mockResolvedValueOnce({ id: "existing-assignment" });
    mockRoleAssignmentsCreate.mockRejectedValue(
      new Error("The request was incorrectly formatted.")
    );

    const result = await assignSmtpEntraRole(ACS_RESOURCE_ID);

    expect(result.ok).toBe(true);
    expect(mockRoleAssignmentsGet).toHaveBeenCalledTimes(2);
  });

  it("surfaces the 400 error when the recovery GET also fails (genuine bad request)", async () => {
    mockRoleAssignmentsGet.mockRejectedValue(new Error("RoleAssignmentNotFound"));
    mockRoleAssignmentsCreate.mockRejectedValue(
      new Error("The request was incorrectly formatted.")
    );

    const result = await assignSmtpEntraRole(ACS_RESOURCE_ID);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("incorrectly formatted");
  });

  it("returns ok:false on generic failure", async () => {
    mockRoleAssignmentsGet.mockRejectedValue(new Error("RoleAssignmentNotFound"));
    mockRoleAssignmentsCreate.mockRejectedValue(new Error("role assignment failed"));
    const result = await assignSmtpEntraRole(ACS_RESOURCE_ID);
    expect(result.ok).toBe(false);
  });
});

// ─── createSmtpUsername ──────────────────────────────────────────────────────

describe("createSmtpUsername", () => {
    // Default: list returns no matches so the create-path is exercised.
    async function* emptyList() {}

    it("returns ok:true if Azure returns 'The username cannot be changed after creation'", async () => {
      mockSmtpUsernamesList.mockReturnValue(emptyList());
      mockSmtpUsernamesCreateOrUpdate.mockRejectedValue(new Error("The username cannot be changed after creation"));
      async function* listWithMatch() { yield { username: "user@example.com" }; }
      // After the create-error retry, list will be called again — surface the match
      mockSmtpUsernamesList.mockReturnValueOnce(emptyList()).mockReturnValueOnce(listWithMatch());
      const result = await createSmtpUsername(RG, ACS_NAME, "user@example.com");
      expect(result.ok).toBe(true);
    });

    it("returns ok:true if 'The username is not available.' but address found in the list (registered under different resource name)", async () => {
      async function* listWithMatch() { yield { username: "user@example.com" }; }
      // First list (pre-create check) returns no match; second list (post-error recovery) returns the match.
      mockSmtpUsernamesList.mockReturnValueOnce(emptyList()).mockReturnValueOnce(listWithMatch());
      mockSmtpUsernamesCreateOrUpdate.mockRejectedValue(new Error("The username is not available."));
      const result = await createSmtpUsername(RG, ACS_NAME, "user@example.com");
      expect(result.ok).toBe(true);
    });

    it("returns ok:false if 'The username is not available.' and address absent from the list (truly reserved)", async () => {
      async function* listWithoutMatch() { yield { username: "other@example.com" }; }
      mockSmtpUsernamesList.mockReturnValue(listWithoutMatch());
      mockSmtpUsernamesCreateOrUpdate.mockRejectedValue(new Error("The username is not available."));
      const result = await createSmtpUsername(RG, ACS_NAME, "user@example.com");
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toContain("The username is not available.");
    });
  it("calls smtpUsernames.createOrUpdate with domain-qualified ARM resource name when username not yet registered", async () => {
    mockSmtpUsernamesList.mockReturnValue(emptyList());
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
      "user--send-example-com",   // domain-qualified → no cross-domain collisions
      expect.objectContaining({
        username: "user@send.example.com",  // body username = full email
        entraApplicationId: "entra-app-id",
        tenantId: "tenant-abc",
      })
    );
  });

  it("sanitises dots in local part AND domain for the ARM resource name path parameter", async () => {
    mockSmtpUsernamesList.mockReturnValue(emptyList());
    mockSmtpUsernamesCreateOrUpdate.mockResolvedValue({});

    await createSmtpUsername(RG, ACS_NAME, "nick.saa@send.example.com");

    expect(mockSmtpUsernamesCreateOrUpdate).toHaveBeenCalledWith(
      RG,
      ACS_NAME,
      "nick-saa--send-example-com",
      expect.objectContaining({ username: "nick.saa@send.example.com" })
    );
  });

  it("returns ok:true without calling createOrUpdate when an SmtpUsername with matching username already exists (any resource name)", async () => {
    async function* listWithMatch() { yield { name: "legacy-resource-name", username: "user@send.example.com" }; }
    mockSmtpUsernamesList.mockReturnValue(listWithMatch());

    const result = await createSmtpUsername(RG, ACS_NAME, "user@send.example.com");

    expect(result.ok).toBe(true);
    expect(mockSmtpUsernamesCreateOrUpdate).not.toHaveBeenCalled();
    expect(mockSmtpUsernamesDelete).not.toHaveBeenCalled();
  });

  it("never deletes an existing SmtpUsername resource (cross-domain safety)", async () => {
    // The old code deleted a "stale" resource by ARM resource name on mismatch.
    // That was the root cause of cross-domain destruction. Make sure we never
    // call delete from this code path under any normal scenario.
    mockSmtpUsernamesList.mockReturnValue(emptyList());
    mockSmtpUsernamesCreateOrUpdate.mockResolvedValue({});

    await createSmtpUsername(RG, ACS_NAME, "user@send.example.com");
    await createSmtpUsername(RG, ACS_NAME, "user@other.example.com");

    expect(mockSmtpUsernamesDelete).not.toHaveBeenCalled();
  });

  it("returns ok:false on failure", async () => {
    mockSmtpUsernamesList.mockReturnValue(emptyList());
    mockSmtpUsernamesCreateOrUpdate.mockRejectedValue(new Error("smtp create failed"));
    const result = await createSmtpUsername(RG, ACS_NAME, "user@example.com");
    expect(result.ok).toBe(false);
  });
});

// ─── createSenderUsername ────────────────────────────────────────────────────

describe("createSenderUsername", () => {
  it("calls senderUsernames.createOrUpdate with ARM-safe local part and defaults displayName to localPart", async () => {
    mockSenderUsernamesCreateOrUpdate.mockResolvedValue({});

    const result = await createSenderUsername(RG, ECS_NAME, DOMAIN_NAME, "user@send.example.com");

    expect(result.ok).toBe(true);
    expect(mockSenderUsernamesCreateOrUpdate).toHaveBeenCalledWith(
      RG,
      ECS_NAME,
      DOMAIN_NAME,
      "user",
      { username: "user", displayName: "user" }
    );
  });

  it("passes provided displayName through to Azure", async () => {
    mockSenderUsernamesCreateOrUpdate.mockResolvedValue({});

    await createSenderUsername(RG, ECS_NAME, DOMAIN_NAME, "user@send.example.com", "Nikunj Soni");

    expect(mockSenderUsernamesCreateOrUpdate).toHaveBeenCalledWith(
      RG,
      ECS_NAME,
      DOMAIN_NAME,
      "user",
      { username: "user", displayName: "Nikunj Soni" }
    );
  });

  it("sanitises dots in local part for the resource name", async () => {
    mockSenderUsernamesCreateOrUpdate.mockResolvedValue({});

    await createSenderUsername(RG, ECS_NAME, DOMAIN_NAME, "nick.saa@send.example.com");

    expect(mockSenderUsernamesCreateOrUpdate).toHaveBeenCalledWith(
      RG,
      ECS_NAME,
      DOMAIN_NAME,
      "nick-saa",
      { username: "nick-saa", displayName: "nick-saa" }
    );
  });

  it("returns ok:false on failure", async () => {
    mockSenderUsernamesCreateOrUpdate.mockRejectedValue(new Error("sender create failed"));
    const result = await createSenderUsername(RG, ECS_NAME, DOMAIN_NAME, "user@example.com");
    expect(result.ok).toBe(false);
  });
});
