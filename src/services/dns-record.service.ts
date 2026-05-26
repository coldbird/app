import crypto from "crypto";
import type { ActionResult } from "@/types";
import type { DnsRecord, DnsEditSession, SecurityLevel } from "@/types/dns-record.types";
import { findDomainById } from "@/repositories/domain.repository";
import {
  upsertDnsEditToken,
  findActiveDnsEditSession,
  findPendingDnsEditToken,
  markDnsEditTokenVerified,
} from "@/repositories/dns-edit-token.repository";
import {
  listAllDnsRecords,
  createCloudflareDnsRecord,
  updateCloudflareDnsRecord,
  deleteCloudflareDnsRecord,
  getZoneSecurityLevel,
  setZoneSecurityLevel,
} from "@/services/cloudflare-dns.service";
import { sendDnsEditOtpEmail } from "@/services/email.service";
import { findUserById } from "@/repositories/user.repository";

const DNS_EDIT_SESSION_MINUTES = 60;

// ─── Helpers ────────────────────────────────────────────────────────────────

function generateOtpCode(): string {
  return crypto.randomInt(100_000, 999_999).toString();
}

async function getDomainWithZone(domainId: string, userId: string) {
  const domain = await findDomainById(domainId, userId);
  if (!domain) return null;
  if (!domain.cloudflareZoneId) return null;
  return domain;
}

async function assertActiveEditSession(
  domainId: string,
  userId: string,
): Promise<ActionResult | null> {
  const session = await findActiveDnsEditSession(userId, domainId);
  if (!session) {
    return { success: false, error: "DNS editing is not unlocked. Please verify with OTP first." };
  }
  return null;
}

// ─── DNS Records ────────────────────────────────────────────────────────────

export async function getDnsRecords(
  domainId: string,
  userId: string,
): Promise<ActionResult<DnsRecord[]>> {
  const domain = await getDomainWithZone(domainId, userId);
  if (!domain?.cloudflareZoneId) return { success: false, error: "Domain not found or missing Cloudflare Zone ID." };

  return listAllDnsRecords(domain.cloudflareZoneId);
}

export async function createDnsRecord(
  domainId: string,
  userId: string,
  data: { type: string; name: string; content: string; ttl: number; proxied: boolean; priority?: number },
): Promise<ActionResult<DnsRecord>> {
  if (data.type === "NS") return { success: false, error: "NS records cannot be created." };

  const domain = await getDomainWithZone(domainId, userId);
  if (!domain?.cloudflareZoneId) return { success: false, error: "Domain not found or missing Cloudflare Zone ID." };

  const sessionError = await assertActiveEditSession(domainId, userId);
  if (sessionError) return sessionError as ActionResult<DnsRecord>;

  return createCloudflareDnsRecord(domain.cloudflareZoneId, data);
}

export async function updateDnsRecord(
  domainId: string,
  userId: string,
  recordId: string,
  data: { type: string; name: string; content: string; ttl: number; proxied: boolean; priority?: number },
): Promise<ActionResult<DnsRecord>> {
  if (data.type === "NS") return { success: false, error: "NS records cannot be edited." };

  const domain = await getDomainWithZone(domainId, userId);
  if (!domain?.cloudflareZoneId) return { success: false, error: "Domain not found or missing Cloudflare Zone ID." };

  const sessionError = await assertActiveEditSession(domainId, userId);
  if (sessionError) return sessionError as ActionResult<DnsRecord>;

  return updateCloudflareDnsRecord(domain.cloudflareZoneId, recordId, data);
}

export async function deleteDnsRecord(
  domainId: string,
  userId: string,
  recordId: string,
): Promise<ActionResult> {
  const domain = await getDomainWithZone(domainId, userId);
  if (!domain?.cloudflareZoneId) return { success: false, error: "Domain not found or missing Cloudflare Zone ID." };

  const sessionError = await assertActiveEditSession(domainId, userId);
  if (sessionError) return sessionError;

  return deleteCloudflareDnsRecord(domain.cloudflareZoneId, recordId);
}

// ─── OTP Flow ───────────────────────────────────────────────────────────────

export async function requestDnsEditOtp(
  domainId: string,
  userId: string,
): Promise<ActionResult> {
  const domain = await getDomainWithZone(domainId, userId);
  if (!domain) return { success: false, error: "Domain not found or missing Cloudflare Zone ID." };

  const user = await findUserById(userId);
  if (!user) return { success: false, error: "User not found." };

  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + DNS_EDIT_SESSION_MINUTES * 60 * 1000);

  await upsertDnsEditToken(userId, domainId, code, expiresAt);

  const emailResult = await sendDnsEditOtpEmail(user.email, code, domain.name);
  if (!emailResult.success) {
    return { success: false, error: "Failed to send verification code." };
  }

  return { success: true };
}

export async function verifyDnsEditOtp(
  domainId: string,
  userId: string,
  code: string,
): Promise<ActionResult<DnsEditSession>> {
  const token = await findPendingDnsEditToken(userId, domainId, code);
  if (!token) {
    return { success: false, error: "Invalid or expired verification code." };
  }

  const verified = await markDnsEditTokenVerified(token.id);
  return {
    success: true,
    data: {
      active: true,
      expiresAt: verified.expiresAt.toISOString(),
    },
  };
}

export async function getDnsEditSession(
  domainId: string,
  userId: string,
): Promise<ActionResult<DnsEditSession>> {
  const session = await findActiveDnsEditSession(userId, domainId);
  if (!session) {
    return { success: true, data: { active: false } };
  }
  return {
    success: true,
    data: { active: true, expiresAt: session.expiresAt.toISOString() },
  };
}

// ─── Security Level ─────────────────────────────────────────────────────────

export async function getDomainSecurityLevel(
  domainId: string,
  userId: string,
): Promise<ActionResult<{ level: SecurityLevel }>> {
  const domain = await getDomainWithZone(domainId, userId);
  if (!domain?.cloudflareZoneId) return { success: false, error: "Domain not found or missing Cloudflare Zone ID." };

  return getZoneSecurityLevel(domain.cloudflareZoneId);
}

export async function setDomainSecurityLevel(
  domainId: string,
  userId: string,
  level: SecurityLevel,
): Promise<ActionResult> {
  const domain = await getDomainWithZone(domainId, userId);
  if (!domain?.cloudflareZoneId) return { success: false, error: "Domain not found or missing Cloudflare Zone ID." };

  const sessionError = await assertActiveEditSession(domainId, userId);
  if (sessionError) return sessionError;

  return setZoneSecurityLevel(domain.cloudflareZoneId, level);
}
