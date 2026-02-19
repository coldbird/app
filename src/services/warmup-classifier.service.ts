/**
 * Warmup email classifier — heuristic-based detection of warmup/deliverability emails.
 *
 * Signals:
 * 1. Self-loop: sender domain matches one of the user's own domains
 * 2. Known warmup service headers (X-Mailer, List-Id, etc.)
 * 3. Subject pattern matching for common warmup phrases
 */

import type { WarmupFilterConfig, EmailAddress } from "@/types/reply.types";

// ─── Known warmup service identifiers ───────────────────────────────────────

const WARMUP_MAILER_PATTERNS = [
  "instantly",
  "smartlead",
  "lemwarm",
  "mailwarm",
  "warmbox",
  "mailreach",
  "warmup inbox",
  "inboxally",
] as const;

const WARMUP_SUBJECT_PATTERNS = [
  /\bwarmup\b/i,
  /\bwarm[- ]?up\b/i,
  /\bdeliverability\b/i,
  /\bemail warm/i,
] as const;

// ─── Header extraction helpers ──────────────────────────────────────────────

interface ClassifiableHeaders {
  readonly xMailer?: string;
  readonly listId?: string;
  readonly precedence?: string;
  readonly xEntityRefId?: string;
}

function extractDomain(address: string): string {
  const atIdx = address.lastIndexOf("@");
  return atIdx >= 0 ? address.slice(atIdx + 1).toLowerCase() : "";
}

// ─── Classifier ─────────────────────────────────────────────────────────────

/**
 * Returns true if the email is likely a warmup/deliverability email.
 */
export function isWarmupEmail(
  from: EmailAddress,
  to: readonly EmailAddress[],
  subject: string,
  headers: ClassifiableHeaders,
  config: WarmupFilterConfig,
): boolean {
  // Signal 1: Self-loop — sender domain is one of the user's domains
  const fromDomain = extractDomain(from.address);
  const userDomainSet = new Set(config.userDomains.map((d) => d.toLowerCase()));

  if (fromDomain && userDomainSet.has(fromDomain)) {
    // Also check if recipient is on a user domain (bidirectional warmup)
    const toDomainMatch = to.some((addr) =>
      userDomainSet.has(extractDomain(addr.address)),
    );
    if (toDomainMatch) return true;
  }

  // Signal 2: Known warmup service X-Mailer header
  const xMailer = (headers.xMailer ?? "").toLowerCase();
  if (xMailer && WARMUP_MAILER_PATTERNS.some((p) => xMailer.includes(p))) {
    return true;
  }

  // Signal 3: Known warmup List-Id or X-Entity-Ref-Id patterns
  const listId = (headers.listId ?? "").toLowerCase();
  if (listId && WARMUP_MAILER_PATTERNS.some((p) => listId.includes(p))) {
    return true;
  }

  const xEntityRefId = (headers.xEntityRefId ?? "").toLowerCase();
  if (xEntityRefId && WARMUP_MAILER_PATTERNS.some((p) => xEntityRefId.includes(p))) {
    return true;
  }

  // Signal 4: Subject patterns (weakest signal — only if from user domain)
  if (fromDomain && userDomainSet.has(fromDomain)) {
    if (WARMUP_SUBJECT_PATTERNS.some((p) => p.test(subject))) {
      return true;
    }
  }

  return false;
}

/** Headers to fetch from IMAP for warmup classification. */
export const WARMUP_CLASSIFICATION_HEADERS = [
  "x-mailer",
  "list-id",
  "precedence",
  "x-entity-ref-id",
] as const;

/**
 * Parse raw header block into ClassifiableHeaders.
 */
export function parseClassificationHeaders(
  rawHeaders: string,
): ClassifiableHeaders {
  const entries = rawHeaders
    .split("\r\n")
    .filter(Boolean)
    .map((line: string) => {
      const idx = line.indexOf(":");
      return idx > 0
        ? ([line.slice(0, idx).toLowerCase().trim(), line.slice(idx + 1).trim()] as const)
        : null;
    })
    .filter(Boolean) as ReadonlyArray<readonly [string, string]>;

  const map = new Map(entries);

  return {
    xMailer: map.get("x-mailer"),
    listId: map.get("list-id"),
    precedence: map.get("precedence"),
    xEntityRefId: map.get("x-entity-ref-id"),
  };
}
