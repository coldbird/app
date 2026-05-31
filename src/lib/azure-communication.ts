import { createHash } from "crypto";
import { toArmSafeLocalPart } from "@/lib/utils";
import { ClientSecretCredential } from "@azure/identity";
import { CommunicationServiceManagementClient } from "@azure/arm-communication";
import { ResourceManagementClient } from "@azure/arm-resources";
import { AuthorizationManagementClient } from "@azure/arm-authorization";
import {
  AZURE_SUBSCRIPTION_ID,
  AZURE_TENANT_ID,
  AZURE_CLIENT_ID,
  AZURE_CLIENT_SECRET,
  AZURE_LOCATION,
  AZURE_SMTP_ENTRA_APP_ID,
  AZURE_SMTP_ENTRA_OBJECT_ID,
  AZURE_SMTP_ROLE_DEFINITION_ID,
  AZURE_SP_OBJECT_ID,
} from "@/lib/constants";

// ─── Types ───────────────────────────────────────────────────────────────────

export type AzureVerificationRecords = {
  readonly domainTxtName: string;
  readonly domainTxtValue: string;
  readonly dkim1Name: string;
  readonly dkim1Value: string;
  readonly dkim2Name: string;
  readonly dkim2Value: string;
};

type AzureResult<T = undefined> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string }
  | { readonly ok: false; readonly pending: true; readonly error: string };

/** Sentinel returned when an Azure resource is still being provisioned. */
export const STILL_PROVISIONING = "STILL_PROVISIONING" as const;

export function isStillProvisioning(r: { ok: false; error: string }): boolean {
  return (
    r.error === STILL_PROVISIONING ||
    r.error.includes("being provisioned") ||
    r.error.includes("OperationNotAllowed")
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Returns the first 8 hex chars of the SHA-256 hash of a customer ID. */
export function hashCustomerId(customerId: string): string {
  return createHash("sha256").update(customerId).digest("hex").slice(0, 8);
}

function rgName(customerId: string): string {
  return `coldbirds-rg-${hashCustomerId(customerId)}`;
}

function ecsName(customerId: string): string {
  return `coldbirds-ecs-${hashCustomerId(customerId)}`;
}

function acsName(customerId: string): string {
  return `coldbirds-acs-${hashCustomerId(customerId)}`;
}

function getCredential(): ClientSecretCredential {
  return new ClientSecretCredential(
    AZURE_TENANT_ID,
    AZURE_CLIENT_ID,
    AZURE_CLIENT_SECRET
  );
}

function getCommsClient(): CommunicationServiceManagementClient {
  return new CommunicationServiceManagementClient(
    getCredential(),
    AZURE_SUBSCRIPTION_ID
  );
}

function getResourceClient(): ResourceManagementClient {
  return new ResourceManagementClient(getCredential(), AZURE_SUBSCRIPTION_ID);
}

function getAuthClient(): AuthorizationManagementClient {
  return new AuthorizationManagementClient(
    getCredential(),
    AZURE_SUBSCRIPTION_ID
  );
}

function toError(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

// ─── Pre-flight: ensure provisioner has Contributor on the subscription ────────

/**
 * Idempotently assigns the Contributor role to the provisioning service principal
 * at subscription scope. Requires AZURE_SP_OBJECT_ID to be set and the SP to
 * have at least "User Access Administrator" on the subscription (granted once
 * via setup-azure-sp.sh).
 */
export async function ensureProvisionerRole(): Promise<AzureResult<undefined>> {
  if (!AZURE_SP_OBJECT_ID) {
    return { ok: false, error: "AZURE_SP_OBJECT_ID is not set. Run: az ad sp show --id $AZURE_CLIENT_ID --query id -o tsv" };
  }

  const scope = `/subscriptions/${AZURE_SUBSCRIPTION_ID}`;
  // Built-in Contributor role definition ID (stable across all tenants)
  const contributorRoleId = "b24988ac-6180-42a0-ab88-20f7382dd24c";
  const roleDefinitionId = `${scope}/providers/Microsoft.Authorization/roleDefinitions/${contributorRoleId}`;

  // Deterministic assignment name so re-runs are idempotent
  const assignmentName = createHash("sha256")
    .update(`${AZURE_SP_OBJECT_ID}:contributor:${AZURE_SUBSCRIPTION_ID}`)
    .digest("hex")
    .slice(0, 32);
  const uuid = [
    assignmentName.slice(0, 8),
    assignmentName.slice(8, 12),
    `4${assignmentName.slice(13, 16)}`,
    `8${assignmentName.slice(17, 20)}`,
    assignmentName.slice(20, 32),
  ].join("-");

  try {
    await getAuthClient().roleAssignments.create(scope, uuid, {
      principalId: AZURE_SP_OBJECT_ID,
      roleDefinitionId,
      principalType: "ServicePrincipal",
    });
    return { ok: true, data: undefined };
  } catch (e) {
    const msg = toError(e);
    if (msg.includes("RoleAssignmentExists") || msg.includes("already exists")) {
      return { ok: true, data: undefined };
    }
    return { ok: false, error: msg };
  }
}

// ─── Resource Group ──────────────────────────────────────────────────────────

export async function createResourceGroup(
  customerId: string
): Promise<AzureResult<{ resourceGroup: string }>> {
  const name = rgName(customerId);
  try {
    await getResourceClient().resourceGroups.createOrUpdate(name, {
      location: AZURE_LOCATION,
    });
    return { ok: true, data: { resourceGroup: name } };
  } catch (e) {
    return { ok: false, error: toError(e) };
  }
}

// ─── Email Communication Service ─────────────────────────────────────────────

export async function createEmailCommunicationService(
  resourceGroup: string,
  customerId: string
): Promise<AzureResult<{ ecsName: string; ecsId: string }>> {
  const name = ecsName(customerId);

  try {
    const existing = await getCommsClient().emailServices.get(resourceGroup, name);
    if (existing.provisioningState === "Succeeded") {
      return { ok: true, data: { ecsName: name, ecsId: existing.id ?? "" } };
    }
    // Still creating — poll again next tick
    return { ok: false, pending: true, error: STILL_PROVISIONING };
  } catch {
    // 404 — resource doesn’t exist yet, kick off creation and return immediately
  }

  try {
    void getCommsClient().emailServices.beginCreateOrUpdate(
      resourceGroup,
      name,
      { location: "global", dataLocation: "United States" }
    );
    return { ok: false, pending: true, error: STILL_PROVISIONING };
  } catch (e) {
    return { ok: false, error: toError(e) };
  }
}

// ─── Custom Domain ───────────────────────────────────────────────────────────

export async function addCustomDomain(
  resourceGroup: string,
  emailServiceName: string,
  domainName: string
): Promise<
  AzureResult<{
    azureDomainName: string;
    azureDomainId: string;
    verificationRecords: AzureVerificationRecords;
  }>
> {
  const client = getCommsClient();

  // Check-before-create: idempotent
  try {
    const existing = await client.domains.get(resourceGroup, emailServiceName, domainName);
    if (existing.provisioningState === "Succeeded") {
      const vr = existing.verificationRecords ?? {};
      return {
        ok: true,
        data: {
          azureDomainName: domainName,
          azureDomainId: existing.id ?? "",
          verificationRecords: {
            domainTxtName: vr.domain?.name ?? "@",
            domainTxtValue: vr.domain?.value ?? "",
            dkim1Name: vr.dkim?.name ?? "",
            dkim1Value: vr.dkim?.value ?? "",
            dkim2Name: vr.dkim2?.name ?? "",
            dkim2Value: vr.dkim2?.value ?? "",
          },
        },
      };
    }
    return { ok: false, pending: true, error: STILL_PROVISIONING };
  } catch {
    // 404 — doesn't exist yet, fire-and-forget
  }

  try {
    void client.domains.beginCreateOrUpdate(
      resourceGroup,
      emailServiceName,
      domainName,
      { location: "global", domainManagement: "CustomerManaged" }
    );
    return { ok: false, pending: true, error: STILL_PROVISIONING };
  } catch (e) {
    return { ok: false, error: toError(e) };
  }
}

// ─── Domain Verification ─────────────────────────────────────────────────────

export async function initiateDomainVerification(
  resourceGroup: string,
  emailServiceName: string,
  domainName: string
): Promise<AzureResult<undefined>> {
  const client = getCommsClient();
  const types = ["Domain", "SPF", "DKIM", "DKIM2"] as const;
  try {
    for (const verificationType of types) {
      await client.domains.beginInitiateVerificationAndWait(
        resourceGroup,
        emailServiceName,
        domainName,
        { verificationType }
      );
    }
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toError(e) };
  }
}

export type DomainVerificationStates = {
  readonly domain: string;
  readonly spf: string;
  readonly dkim: string;
  readonly dkim2: string;
};

export async function checkDomainVerificationStatus(
  resourceGroup: string,
  emailServiceName: string,
  domainName: string
): Promise<AzureResult<{ verified: boolean; states: DomainVerificationStates }>> {
  try {
    const domain = await getCommsClient().domains.get(
      resourceGroup,
      emailServiceName,
      domainName
    );

    const s = domain.verificationStates ?? {};
    const states: DomainVerificationStates = {
      domain: s.domain?.status ?? "Unknown",
      spf:    s.spf?.status    ?? "Unknown",
      dkim:   s.dkim?.status   ?? "Unknown",
      dkim2:  s.dkim2?.status  ?? "Unknown",
    };
    const verified =
      states.domain === "Verified" &&
      states.spf    === "Verified" &&
      states.dkim   === "Verified" &&
      states.dkim2  === "Verified";

    return { ok: true, data: { verified, states } };
  } catch (e) {
    return { ok: false, error: toError(e) };
  }
}

// ─── Communication Service (ACS) ─────────────────────────────────────────────

export async function createCommunicationService(
  resourceGroup: string,
  customerId: string
): Promise<AzureResult<{ acsName: string; acsId: string }>> {
  const name = acsName(customerId);

  try {
    const existing = await getCommsClient().communicationServices.get(resourceGroup, name);
    if (existing.provisioningState === "Succeeded") {
      return { ok: true, data: { acsName: name, acsId: existing.id ?? "" } };
    }
    // Still creating — poll again next tick
    return { ok: false, pending: true, error: STILL_PROVISIONING };
  } catch {
    // 404 — doesn’t exist yet, fire-and-forget
  }

  try {
    void getCommsClient().communicationServices.beginCreateOrUpdate(
      resourceGroup,
      name,
      { location: "global", dataLocation: "United States" }
    );
    return { ok: false, pending: true, error: STILL_PROVISIONING };
  } catch (e) {
    return { ok: false, error: toError(e) };
  }
}

export async function linkEmailDomainToAcs(
  resourceGroup: string,
  communicationServiceName: string,
  azureDomainId: string
): Promise<AzureResult<undefined>> {
  // Azure resource IDs are case-insensitive — normalise before comparing.
  const domainIdLower = azureDomainId.toLowerCase();

  try {
    const existing = await getCommsClient().communicationServices.get(
      resourceGroup,
      communicationServiceName
    );

    const isLinked = (existing.linkedDomains ?? []).some(
      (d) => d.toLowerCase() === domainIdLower
    );

    if (existing.provisioningState === "Succeeded" && isLinked) {
      return { ok: true, data: undefined };
    }

    if (existing.provisioningState !== "Succeeded") {
      // ACS is mid-update — wait for it to settle before sending another request
      return { ok: false, pending: true, error: STILL_PROVISIONING };
    }

    // ACS is Succeeded but domain not linked yet — fire the link update.
    // Preserve all already-linked domains so we don't orphan other provisioned domains.
    const mergedDomains = [
      ...(existing.linkedDomains ?? []),
      azureDomainId,
    ];
    try {
      void getCommsClient().communicationServices.beginCreateOrUpdate(
        resourceGroup,
        communicationServiceName,
        {
          location: "global",
          dataLocation: "United States",
          linkedDomains: mergedDomains,
        }
      );
    } catch (e) {
      return { ok: false, error: toError(e) };
    }
    return { ok: false, pending: true, error: STILL_PROVISIONING };
  } catch {
    // 404 — ACS not found; shouldn't normally happen at this stage but handle gracefully
  }

  try {
    void getCommsClient().communicationServices.beginCreateOrUpdate(
      resourceGroup,
      communicationServiceName,
      {
        location: "global",
        dataLocation: "United States",
        linkedDomains: [azureDomainId],
      }
    );
    return { ok: false, pending: true, error: STILL_PROVISIONING };
  } catch (e) {
    return { ok: false, error: toError(e) };
  }
}

// ─── Role Assignment ──────────────────────────────────────────────────────────

export async function assignSmtpEntraRole(
  acsResourceId: string
): Promise<AzureResult<undefined>> {
  // Guard: empty env var → Azure returns HTTP 400 "The request was incorrectly
  // formatted." which is cryptic.  Surface the real misconfiguration early.
  if (!AZURE_SMTP_ENTRA_OBJECT_ID) {
    return {
      ok: false,
      error:
        "AZURE_SMTP_ENTRA_OBJECT_ID is not configured — set the env var to enable SMTP role assignment",
    };
  }

  // Use a deterministic UUID so re-runs are idempotent
  const assignmentName = createHash("sha256")
    .update(`${acsResourceId}:${AZURE_SMTP_ENTRA_OBJECT_ID}`)
    .digest("hex")
    .slice(0, 32);

  // UUID format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
  const uuid = [
    assignmentName.slice(0, 8),
    assignmentName.slice(8, 12),
    `4${assignmentName.slice(13, 16)}`,
    `8${assignmentName.slice(17, 20)}`,
    assignmentName.slice(20, 32),
  ].join("-");

  const roleDefinitionId = `/subscriptions/${AZURE_SUBSCRIPTION_ID}/providers/Microsoft.Authorization/roleDefinitions/${AZURE_SMTP_ROLE_DEFINITION_ID}`;

  // Check-before-create: when the assignment already exists at this exact
  // scope+UUID, Azure has been observed to return HTTP 400 "The request was
  // incorrectly formatted." instead of the documented 409 "RoleAssignmentExists".
  // The string-based idempotency bypass in the catch block below cannot tell
  // that 400 apart from a genuine bad request, so we probe with a GET first.
  try {
    await getAuthClient().roleAssignments.get(acsResourceId, uuid);
    return { ok: true, data: undefined };
  } catch {
    // Fall through to create — most likely a 404 (assignment doesn't exist yet).
  }

  try {
    await getAuthClient().roleAssignments.create(acsResourceId, uuid, {
      principalId: AZURE_SMTP_ENTRA_OBJECT_ID,
      roleDefinitionId,
      principalType: "ServicePrincipal",
    });
    return { ok: true, data: undefined };
  } catch (e) {
    // Ignore "already exists" error (idempotent)
    const msg = toError(e);
    if (
      msg.includes("RoleAssignmentExists") ||
      msg.includes("already exists") ||
      // Azure occasionally returns this for a duplicate assignment on the same
      // scope+UUID instead of the documented 409.  Re-verify via GET; treat as
      // success only when the assignment is actually there.
      msg.includes("The request was incorrectly formatted")
    ) {
      try {
        await getAuthClient().roleAssignments.get(acsResourceId, uuid);
        return { ok: true, data: undefined };
      } catch {
        // GET failed too — the 400 was not a duplicate, surface the original error.
      }
    }
    return { ok: false, error: msg };
  }
}

// ─── SMTP Username ────────────────────────────────────────────────────────────

export async function createSmtpUsername(
  resourceGroup: string,
  communicationServiceName: string,
  emailAddress: string
): Promise<AzureResult<undefined>> {
  // Safety net: even if the caller already renamed the DB email to be ARM-safe,
  // sanitise the path parameter here as a last-resort guard (no-op when already safe).
  const resourceName = toArmSafeLocalPart(emailAddress);
  const client = getCommsClient();

  // Check-before-create: the `username` field is immutable in Azure after creation,
  // so a plain createOrUpdate on an existing resource returns
  // "The username cannot be changed after creation".
  // If the resource already exists with the correct username, skip creation.
  // If it exists with a stale username (e.g. after an ARM rename), delete first.
  try {
    const existing = await client.smtpUsernames.get(
      resourceGroup,
      communicationServiceName,
      resourceName
    );
    if (existing.username?.toLowerCase() === emailAddress.toLowerCase()) {
      return { ok: true, data: undefined };
    }
    // Stale resource — delete so we can recreate with the current username.
    await client.smtpUsernames.delete(resourceGroup, communicationServiceName, resourceName);
  } catch {
    // 404 — resource doesn't exist yet, fall through to create
  }

  try {
    await client.smtpUsernames.createOrUpdate(
      resourceGroup,
      communicationServiceName,
      resourceName,
      {
        username: emailAddress,
        entraApplicationId: AZURE_SMTP_ENTRA_APP_ID,
        tenantId: AZURE_TENANT_ID,
      }
    );
    return { ok: true, data: undefined };
  } catch (e) {
    const msg = toError(e);
    // Standard idempotency signals — resource already correct, treat as success.
    if (
      msg.includes("The username cannot be changed after creation") ||
      msg.includes("already exists")
    ) {
      return { ok: true, data: undefined };
    }

    // "The username is not available." means the username string is already
    // registered on this ACS resource under a *different* ARM resource name
    // (e.g. created manually via REST API with a different sanitisation, or
    // via the hotfix bootstrap script). Scan the full SmtpUsernames list to
    // confirm the address is already registered — if so, treat as success
    // (SMTP relay will work). Only fail if it is truly absent.
    if (msg.includes("The username is not available.")) {
      try {
        const emailLower = emailAddress.toLowerCase();
        for await (const entry of client.smtpUsernames.list(resourceGroup, communicationServiceName)) {
          if (entry.username?.toLowerCase() === emailLower) {
            return { ok: true, data: undefined };
          }
        }
      } catch {
        // list call failed — fall through to the hard failure below
      }
      // Truly absent AND cannot be created — log full SDK error for diagnostics
      const sdkCode = (e as Record<string, unknown>)["code"];
      const sdkStatus = (e as Record<string, unknown>)["statusCode"];
      const detail = [sdkCode && `code=${sdkCode}`, sdkStatus && `status=${sdkStatus}`]
        .filter(Boolean)
        .join(", ");
      return { ok: false, error: detail ? `${msg} [${detail}]` : msg };
    }

    return { ok: false, error: msg };
  }
}

// ─── Sender Username (MailFrom address) ────────────────────────────────────────

/**
 * Creates or updates a Sender Username (MailFrom address) on the Azure Email domain.
 * This is distinct from the SMTP Username (auth credential on the ACS resource).
 * Without this, the domain does not recognise the address as a valid FROM address.
 *
 * SDK: client.senderUsernames.createOrUpdate(rg, ecsName, domainName, localPart, { username })
 */
export async function createSenderUsername(
  resourceGroup: string,
  emailServiceName: string,
  domainName: string,
  emailAddress: string,
  displayName?: string
): Promise<AzureResult<undefined>> {
  const localPart = toArmSafeLocalPart(emailAddress);

  try {
    await getCommsClient().senderUsernames.createOrUpdate(
      resourceGroup,
      emailServiceName,
      domainName,
      localPart,
      { username: localPart, displayName: displayName ?? localPart }
    );
    return { ok: true, data: undefined };
  } catch (e) {
    return { ok: false, error: toError(e) };
  }
}
