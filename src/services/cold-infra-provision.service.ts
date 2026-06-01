import {
  findColdInfraByDomain,
  findCompletedInfraByCustomer,
  updateColdInfraStatus,
  appendStepLog,
  markColdInfraFailed,
  markColdInfraCompleted,
  createSystemMailboxRecords,
} from "@/repositories/cold-infra.repository";
import {
  findAdminMailboxById,
  updateMailboxAdminFields,
  updateMailboxStatusAdmin,
  updateMailboxEmailAddress,
  markMailboxSenderUsernameCreated,
  confirmMailboxAdmin,
} from "@/repositories/admin.repository";
import { findDomainCloudflareZoneById } from "@/repositories/domain.repository";
import {
  findMailboxByEmail,
  purgeDeletedMailboxByEmail,
} from "@/repositories/mailbox.repository";
import {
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
  ensureProvisionerRole,
  isStillProvisioning,
  type AzureVerificationRecords,
} from "@/lib/azure-communication";
import { addAzureVerificationRecords, syncStalwartDnsRecords } from "@/services/cloudflare.service";
import { randomBytes } from "crypto";
import { createStalwartAccount, ensureStalwartDomain, getStalwartDnsRecords } from "@/lib/stalwart";
import {
  STALWART_HOST,
  STALWART_IMAP_PORT,
  STALWART_SMTP_PORT,
} from "@/lib/constants";
import { toArmSafeLocalPart } from "@/lib/utils";
import type { ColdInfraStatus } from "@/prisma/enums";

// ─── Types ───────────────────────────────────────────────────────────────────

type ProvisionDTO = {
  readonly id: string;
  readonly customerId: string;
  readonly domainId: string;
  readonly status: ColdInfraStatus;
  readonly resourceGroup: string | null;
  readonly ecsName: string | null;
  readonly ecsId: string | null;
  readonly acsName: string | null;
  readonly acsId: string | null;
  readonly azureDomainName: string | null;
  readonly azureDomainId: string | null;
  readonly verificationRecords: unknown;
  readonly stepLog: unknown;
  readonly errorMessage: string | null;
  readonly failedStep: string | null;
  readonly systemMailboxesCreated: boolean;
};

// ─── State machine ────────────────────────────────────────────────────────────

/**
 * Advances the coldInfra provisioning state machine by one step.
 * Each call moves the provision forward exactly one step, or stays if
 * still waiting (VERIFYING_DOMAIN polling).
 * Returns the updated provision DTO.
 */
export async function advanceProvisionStep(domainId: string): Promise<ProvisionDTO> {
  const provision = await findColdInfraByDomain(domainId);
  if (!provision) throw new Error("No provision record found for domain");

  const at = new Date().toISOString();

  switch (provision.status as ColdInfraStatus) {
    case "PENDING":
      return stepPending(provision as ProvisionDTO, at);

    case "CREATING_RESOURCE_GROUP":
      return stepCreatingResourceGroup(provision as ProvisionDTO, at);

    case "CREATING_EMAIL_SERVICE":
      return stepCreatingEmailService(provision as ProvisionDTO, at);

    case "ADDING_DOMAIN":
    case "VERIFYING_DOMAIN":
      return stepVerifyingDomain(provision as ProvisionDTO, at);

    case "CREATING_ACS":
      return stepCreatingAcs(provision as ProvisionDTO, at);

    case "LINKING_DOMAIN":
      return stepLinkingDomain(provision as ProvisionDTO, at);

    case "ASSIGNING_ROLE":
      return stepAssigningRole(provision as ProvisionDTO, at);

    case "COMPLETED":
      return provision as ProvisionDTO;

    case "FAILED": {
      // Resume from the specific step that failed rather than restarting from PENDING.
      // failedStep stores provision.status at the time of failure (set by every
      // markColdInfraFailed call below), so restoring to it routes the switch to
      // the correct step handler without replaying already-completed steps.
      const retryStatus = (provision.failedStep as ColdInfraStatus | null) ?? "PENDING";
      await updateColdInfraStatus(provision.id, retryStatus, { errorMessage: null, failedStep: null });
      const retryProvision = { ...provision, status: retryStatus, errorMessage: null, failedStep: null };
      switch (retryStatus) {
        case "PENDING":                 return stepPending(retryProvision, at);
        case "CREATING_RESOURCE_GROUP": return stepCreatingResourceGroup(retryProvision, at);
        case "CREATING_EMAIL_SERVICE":  return stepCreatingEmailService(retryProvision, at);
        case "ADDING_DOMAIN":
        case "VERIFYING_DOMAIN":        return stepVerifyingDomain(retryProvision, at);
        case "CREATING_ACS":            return stepCreatingAcs(retryProvision, at);
        case "LINKING_DOMAIN":          return stepLinkingDomain(retryProvision, at);
        case "ASSIGNING_ROLE":          return stepAssigningRole(retryProvision, at);
        default:                        return stepPending(retryProvision, at);
      }
    }
  }
}

// ─── Step handlers ────────────────────────────────────────────────────────────

async function stepPending(provision: ProvisionDTO, at: string): Promise<ProvisionDTO> {
  // Ensure the provisioning SP has Contributor on the subscription before
  // creating any resources. Idempotent — no-ops if role already exists.
  const roleCheck = await ensureProvisionerRole();
  if (!roleCheck.ok) {
    await appendStepLog(provision.id, { step: "PENDING", status: "error", at, error: roleCheck.error });
    await markColdInfraFailed(provision.id, provision.status, roleCheck.error);
    return { ...provision, status: "FAILED", errorMessage: roleCheck.error };
  }

  const existing = await findCompletedInfraByCustomer(provision.customerId);

  if (existing) {
    // Reuse existing customer infra — jump to CREATING_EMAIL_SERVICE so that
    // addCustomDomain is called for this new domain before verification is attempted.
    await appendStepLog(provision.id, { step: "PENDING", status: "ok", at });
    await updateColdInfraStatus(provision.id, "CREATING_EMAIL_SERVICE", {
      resourceGroup: existing.resourceGroup ?? undefined,
      ecsName: existing.ecsName ?? undefined,
      ecsId: existing.ecsId ?? undefined,
      acsName: existing.acsName ?? undefined,
      acsId: existing.acsId ?? undefined,
    });
    return { ...provision, status: "CREATING_EMAIL_SERVICE" };
  }

  // New customer — create resource group
  const result = await createResourceGroup(provision.customerId);
  if (!result.ok) {
    await appendStepLog(provision.id, { step: "CREATING_RESOURCE_GROUP", status: "error", at, error: result.error });
    // Auth errors are transient (RBAC propagation delay) — stay in PENDING so
    // the next poll retries with a fresh token instead of hard-failing.
    if (
      result.error.includes("AuthorizationFailed") ||
      result.error.includes("does not have authorization") ||
      result.error.includes("authorization")
    ) {
      return { ...provision, status: "PENDING", errorMessage: result.error };
    }
    await markColdInfraFailed(provision.id, provision.status, result.error);
    return { ...provision, status: "FAILED" };
  }

  await appendStepLog(provision.id, { step: "CREATING_RESOURCE_GROUP", status: "ok", at });
  await updateColdInfraStatus(provision.id, "CREATING_RESOURCE_GROUP", {
    resourceGroup: result.data.resourceGroup,
  });
  return { ...provision, status: "CREATING_RESOURCE_GROUP" };
}

async function stepCreatingResourceGroup(provision: ProvisionDTO, at: string): Promise<ProvisionDTO> {
  const result = await createEmailCommunicationService(
    provision.resourceGroup as string,
    provision.customerId
  );
  if (!result.ok) {
    if (isStillProvisioning(result)) {
      // ECS is still being created from a previous attempt — wait for next poll
      return provision;
    }
    await appendStepLog(provision.id, { step: "CREATING_EMAIL_SERVICE", status: "error", at, error: result.error });
    await markColdInfraFailed(provision.id, provision.status, result.error);
    return { ...provision, status: "FAILED" };
  }

  await appendStepLog(provision.id, { step: "CREATING_EMAIL_SERVICE", status: "ok", at });
  await updateColdInfraStatus(provision.id, "CREATING_EMAIL_SERVICE", {
    ecsName: result.data.ecsName,
    ecsId: result.data.ecsId,
  });
  return { ...provision, status: "CREATING_EMAIL_SERVICE" };
}

async function stepCreatingEmailService(provision: ProvisionDTO, at: string): Promise<ProvisionDTO> {
  const domainName = provision.azureDomainName as string;

  // 1. Create Azure domain resource + get verification records
  const domainResult = await addCustomDomain(
    provision.resourceGroup as string,
    provision.ecsName as string,
    domainName
  );
  if (!domainResult.ok) {
    if (isStillProvisioning(domainResult)) {
      // Azure domain resource still being created — wait for next poll
      return provision;
    }
    await appendStepLog(provision.id, { step: "ADDING_DOMAIN", status: "error", at, error: domainResult.error });
    await markColdInfraFailed(provision.id, provision.status, domainResult.error);
    return { ...provision, status: "FAILED" };
  }

  // 2. Add DNS records to Cloudflare (idempotent)
  const zoneId = await findDomainCloudflareZoneById(provision.domainId);
  if (zoneId) {
    const cfResult = await addAzureVerificationRecords(
      zoneId,
      domainName,
      domainResult.data.verificationRecords
    );
    if (!cfResult.success) {
      await appendStepLog(provision.id, { step: "ADDING_DOMAIN", status: "error", at, error: cfResult.error });
      await markColdInfraFailed(provision.id, provision.status, cfResult.error ?? "Cloudflare DNS failed");
      return { ...provision, status: "FAILED" };
    }
  }

  // 3. Initiate Azure domain verification
  const verifyResult = await initiateDomainVerification(
    provision.resourceGroup as string,
    provision.ecsName as string,
    domainName
  );
  if (!verifyResult.ok) {
    await appendStepLog(provision.id, { step: "ADDING_DOMAIN", status: "error", at, error: verifyResult.error });
    await markColdInfraFailed(provision.id, provision.status, verifyResult.error);
    return { ...provision, status: "FAILED" };
  }

  await appendStepLog(provision.id, { step: "ADDING_DOMAIN", status: "ok", at });
  await updateColdInfraStatus(provision.id, "ADDING_DOMAIN", {
    azureDomainId: domainResult.data.azureDomainId,
    verificationRecords: domainResult.data.verificationRecords,
  });
  return { ...provision, status: "ADDING_DOMAIN" };
}

async function stepVerifyingDomain(provision: ProvisionDTO, at: string): Promise<ProvisionDTO> {
  // Re-add DNS records on every poll — they may have been skipped on the first pass
  // (e.g. existing SPF record blocked the TXT, or zoneId was missing). Idempotent.
  if (provision.verificationRecords && provision.domainId) {
    const zoneId = await findDomainCloudflareZoneById(provision.domainId);
    if (zoneId) {
      await addAzureVerificationRecords(
        zoneId,
        provision.azureDomainName as string,
        provision.verificationRecords as unknown as AzureVerificationRecords
      );
    }
  }

  // Re-trigger Azure DNS verification check on every poll.
  // Azure does NOT auto-recheck — calling initiateDomainVerification forces it to
  // re-read the DNS records. Without this, checkDomainVerificationStatus would
  // always return the stale "not verified" state that was recorded when the domain
  // was first added (before DNS had a chance to propagate).
  const reVerifyResult = await initiateDomainVerification(
    provision.resourceGroup as string,
    provision.ecsName as string,
    provision.azureDomainName as string
  );
  if (!reVerifyResult.ok) {
    // Transient failure (token refresh, Azure throttle, etc.) — log and wait.
    // Don't hard-fail: DNS records are already set and the next poll will retry.
    await appendStepLog(provision.id, {
      step: "VERIFYING_DOMAIN",
      status: "pending",
      at,
      error: `re-initiate transient: ${reVerifyResult.error}`,
    });
    await updateColdInfraStatus(provision.id, "VERIFYING_DOMAIN");
    return { ...provision, status: "VERIFYING_DOMAIN" };
  }

  const statusResult = await checkDomainVerificationStatus(
    provision.resourceGroup as string,
    provision.ecsName as string,
    provision.azureDomainName as string
  );

  if (!statusResult.ok) {
    await appendStepLog(provision.id, { step: "VERIFYING_DOMAIN", status: "error", at, error: statusResult.error });
    await markColdInfraFailed(provision.id, provision.status, statusResult.error);
    return { ...provision, status: "FAILED" };
  }

  if (!statusResult.data.verified) {
    await appendStepLog(provision.id, {
      step: "VERIFYING_DOMAIN",
      status: "pending",
      at,
    });
    await updateColdInfraStatus(provision.id, "VERIFYING_DOMAIN");
    return { ...provision, status: "VERIFYING_DOMAIN" };
  }

  // Verified — create ACS
  const acsResult = await createCommunicationService(
    provision.resourceGroup as string,
    provision.customerId
  );
  if (!acsResult.ok) {
    if (isStillProvisioning(acsResult)) {
      // ACS is still being created from a previous attempt — wait for next poll
      return provision;
    }
    await appendStepLog(provision.id, { step: "CREATING_ACS", status: "error", at, error: acsResult.error });
    await markColdInfraFailed(provision.id, provision.status, acsResult.error);
    return { ...provision, status: "FAILED" };
  }

  await appendStepLog(provision.id, { step: "CREATING_ACS", status: "ok", at });
  await updateColdInfraStatus(provision.id, "CREATING_ACS", {
    acsName: acsResult.data.acsName,
    acsId: acsResult.data.acsId,
  });
  return { ...provision, status: "CREATING_ACS" };
}

async function stepCreatingAcs(provision: ProvisionDTO, at: string): Promise<ProvisionDTO> {
  const result = await linkEmailDomainToAcs(
    provision.resourceGroup as string,
    provision.acsName as string,
    provision.azureDomainId as string
  );
  if (!result.ok) {
    if (isStillProvisioning(result)) {
      // ACS still processing the domain link — wait for next poll
      return provision;
    }
    await appendStepLog(provision.id, { step: "LINKING_DOMAIN", status: "error", at, error: result.error });
    await markColdInfraFailed(provision.id, provision.status, result.error);
    return { ...provision, status: "FAILED" };
  }

  await appendStepLog(provision.id, { step: "LINKING_DOMAIN", status: "ok", at });
  await updateColdInfraStatus(provision.id, "LINKING_DOMAIN", undefined);
  return { ...provision, status: "LINKING_DOMAIN" };
}

async function stepLinkingDomain(provision: ProvisionDTO, at: string): Promise<ProvisionDTO> {
  const result = await assignSmtpEntraRole(provision.acsId as string);
  if (!result.ok) {
    if (isStillProvisioning(result)) {
      return provision;
    }
    await appendStepLog(provision.id, { step: "ASSIGNING_ROLE", status: "error", at, error: result.error });
    await markColdInfraFailed(provision.id, provision.status, result.error);
    return { ...provision, status: "FAILED" };
  }

  await appendStepLog(provision.id, { step: "ASSIGNING_ROLE", status: "ok", at });
  await updateColdInfraStatus(provision.id, "ASSIGNING_ROLE", undefined);
  return { ...provision, status: "ASSIGNING_ROLE" };
}

async function stepAssigningRole(provision: ProvisionDTO, at: string): Promise<ProvisionDTO> {
  await appendStepLog(provision.id, { step: "COMPLETED", status: "ok", at });
  await markColdInfraCompleted(provision.id);

  // Create system mailbox DB rows. Failure MUST NOT fail the provision —
  // the user's primary mailboxes still need to come online.
  try {
    if (!provision.systemMailboxesCreated) {
      const r = await createSystemMailboxRecords({
        provisionId: provision.id,
        customerId: provision.customerId,
        domainId: provision.domainId,
        domainName: provision.azureDomainName as string,
      });
      console.info("[stepAssigningRole] system mailboxes seeded", JSON.stringify(r));
    }
  } catch (err) {
    console.warn("[stepAssigningRole] system mailbox seed failed (non-fatal)", err);
  }

  return { ...provision, status: "COMPLETED" };
}

// ─── Per-mailbox provisioning ─────────────────────────────────────────────────

/** * Short, ARM-safe word prefixes tried in order when Azure rejects a SMTP
 * username as globally reserved (409 "The username is not available.").
 * First matching prefix that is not already taken by another mailbox wins.
 */
const SMTP_USERNAME_CONFLICT_PREFIXES = [
  "hello", "book",  "get",  "am",  "go",
  "hi",    "hey",   "my",   "new", "set",
  "try",   "ask",   "use",  "top", "pro",
  "one",   "ace",   "net",  "web", "hub",
  "key",   "now",   "job",  "fix", "big",
  "add",   "do",    "we",   "be",  "it",
] as const;

/** * Creates an SMTP username for a mailbox on the customer's ACS resource and
 * writes the SMTP credentials back to the Mailbox record.
 * Requires the customer's ColdInfraProvision to be COMPLETED first.
 */
export async function provisionColdInfraMailbox(mailboxId: string): Promise<void> {
  const mailbox = await findAdminMailboxById(mailboxId);
  if (!mailbox) throw new Error(`Mailbox ${mailboxId} not found`);

  const provision = await findColdInfraByDomain(mailbox.domain.id);
  if (!provision || provision.status !== "COMPLETED") {
    throw new Error(
      `ColdInfra provision for domain ${mailbox.domain.id} is not completed`
    );
  }

  // ─── ARM-safe email rename ────────────────────────────────────────────────
  // Azure ARM resource names only allow [a-zA-Z0-9-]. If the stored email has
  // dots/underscores in the local part, rename it in the DB before calling Azure.
  const domainPart = mailbox.emailAddress.split("@")[1] ?? "";
  const safeLocal  = toArmSafeLocalPart(mailbox.emailAddress);

  if (!safeLocal) {
    throw new Error(
      `Mailbox ${mailboxId} email local-part reduces to empty after ARM sanitisation. Rename the mailbox first.`
    );
  }

  const safeEmail = `${safeLocal}@${domainPart}`;
  let finalEmail  = mailbox.emailAddress;

  if (safeEmail !== mailbox.emailAddress) {
    const collision = await findMailboxByEmail(safeEmail);
    if (collision && !collision.deletedAt) {
      throw new Error(
        `Cannot provision mailbox ${mailboxId}: ARM-safe address ${safeEmail} is already taken by an active mailbox. Rename one of them first.`
      );
    }
    if (collision?.deletedAt) {
      // Tombstone occupies the unique slot — clear it, same as addMailbox
      await purgeDeletedMailboxByEmail(safeEmail);
    }
    await updateMailboxEmailAddress(mailboxId, safeEmail);
    finalEmail = safeEmail;
  }
  // ─────────────────────────────────────────────────────────────────────────

  const smtpResult = await createSmtpUsername(
    provision.resourceGroup as string,
    provision.acsName as string,
    finalEmail
  );

  if (!smtpResult.ok) {
    if (smtpResult.error.includes("The username is not available.")) {
      // 409: username is globally reserved in Azure's SMTP relay namespace
      // (typically by a deleted resource in another subscription). Auto-rename
      // the mailbox using a short dictionary prefix and retry.
      const conflictLocal  = finalEmail.split("@")[0] as string;
      const conflictDomain = finalEmail.split("@")[1] ?? "";
      let resolved = false;

      for (const prefix of SMTP_USERNAME_CONFLICT_PREFIXES) {
        const candidateEmail = `${prefix}-${conflictLocal}@${conflictDomain}`;

        const collision = await findMailboxByEmail(candidateEmail);
        if (collision && !collision.deletedAt) continue; // taken by active mailbox
        if (collision?.deletedAt) await purgeDeletedMailboxByEmail(candidateEmail);

        const retryResult = await createSmtpUsername(
          provision.resourceGroup as string,
          provision.acsName as string,
          candidateEmail
        );
        if (retryResult.ok) {
          await updateMailboxEmailAddress(mailboxId, candidateEmail);
          finalEmail = candidateEmail;
          resolved = true;
          break;
        }
      }

      if (!resolved) {
        throw new Error(
          `Failed to create SMTP username: ${smtpResult.error} (all ${SMTP_USERNAME_CONFLICT_PREFIXES.length} dictionary prefixes exhausted)`
        );
      }
    } else {
      throw new Error(`Failed to create SMTP username: ${smtpResult.error}`);
    }
  }

  const senderResult = await createSenderUsername(
    provision.resourceGroup as string,
    provision.ecsName as string,
    provision.azureDomainName as string,
    finalEmail,
    mailbox.virtualProfile
      ? `${mailbox.virtualProfile.firstName} ${mailbox.virtualProfile.lastName}`.trim()
      : undefined
  );
  if (!senderResult.ok) {
    throw new Error(`Failed to create sender username (MailFrom address): ${senderResult.error}`);
  }
  await markMailboxSenderUsernameCreated(mailboxId);

  // Use the user-entered password as the Stalwart credential.
  const stalwartPassword = mailbox.password ?? randomBytes(16).toString("hex");

  // Ensure the domain exists in Stalwart before creating the account.
  // New domains provisioned via coldInfra aren't automatically registered there.
  const domainEnsureResult = await ensureStalwartDomain(domainPart);
  if (!domainEnsureResult.ok) {
    throw new Error(`Failed to register domain in Stalwart: ${domainEnsureResult.error}`);
  }

  const stalwartResult = await createStalwartAccount(
    finalEmail,
    stalwartPassword,
  );
  if (!stalwartResult.ok) {
    throw new Error(
      `Failed to create Stalwart account: ${stalwartResult.error}`,
    );
  }

  // Best-effort DNS sync: push Stalwart-generated DKIM (and MX) TXT records to
  // Cloudflare so the domain's DKIM selector is resolvable immediately after
  // the first mailbox is provisioned. Failure is non-blocking — the backfill
  // script can re-sync any domain where this step silently fails.
  const cfZoneId = mailbox.domain.cloudflareZoneId;
  if (cfZoneId) {
    try {
      const dnsResult = await getStalwartDnsRecords(domainPart);
      if (dnsResult.ok) {
        const filteredRecords = dnsResult.records.filter(
          (r) => !(r.type === "TXT" && r.content.startsWith("v=spf1")),
        );
        await syncStalwartDnsRecords(cfZoneId, filteredRecords);
      } else {
        console.warn(
          `[provisionColdInfraMailbox] Stalwart DNS fetch skipped for ${domainPart}: ${dnsResult.error}`,
        );
      }
    } catch (dnsErr) {
      console.warn(
        `[provisionColdInfraMailbox] Stalwart DNS sync failed for ${domainPart} (non-fatal):`,
        dnsErr,
      );
    }
  }

  await updateMailboxAdminFields(mailboxId, {
    smtpHost: STALWART_HOST,
    smtpPort: STALWART_SMTP_PORT,
    smtpUsername: finalEmail,
    smtpPassword: stalwartPassword,
    imapHost: STALWART_HOST,
    imapPort: STALWART_IMAP_PORT,
    imapUsername: finalEmail,
  });
  await updateMailboxStatusAdmin(mailboxId, "CREATED");
}

// ─── Auto-confirm ─────────────────────────────────────────────────────────────

/**
 * Provisions a coldInfra mailbox end-to-end and immediately confirms it as
 * the admin would do via the UI:
 *  1. provisionColdInfraMailbox — creates Azure + Stalwart resources, writes SMTP/IMAP creds
 *  2. confirmMailboxAdmin — sets adminConfirmed=true, status=ACTIVE
 *
 * Does NOT connect to a sequencer or start warmup.
 */
export async function autoConfirmProvisionedMailbox(mailboxId: string): Promise<void> {
  await provisionColdInfraMailbox(mailboxId);

  const m = await findAdminMailboxById(mailboxId);
  if (!m) throw new Error(`Mailbox ${mailboxId} not found after provisioning`);

  const { smtpHost, smtpPort, smtpUsername, smtpPassword, imapHost, imapPort, imapUsername } = m;
  if (!smtpHost || !smtpPort || !smtpUsername || !smtpPassword || !imapHost || !imapPort || !imapUsername) {
    throw new Error(`Mailbox ${mailboxId} is missing SMTP/IMAP credentials after provisioning`);
  }

  await confirmMailboxAdmin(mailboxId, {
    smtpHost,
    smtpPort,
    smtpUsername,
    smtpPassword,
    imapHost,
    imapPort,
    imapUsername,
  });
}
