# Plan: Fix Missing Stalwart DKIM DNS Records

## Status: Active

---

## Root Cause

**`provisionColdInfraMailbox`** (in `cold-infra-provision.service.ts`) calls:
1. `ensureStalwartDomain(domainPart)` → domain registered in Stalwart, DKIM keys auto-generated
2. `createStalwartAccount(email, password)` → IMAP/SMTP account created
3. **STOPS** — never calls `getStalwartDnsRecords` or `syncStalwartDnsRecords`

The DNS sync step only exists in `provisionStalwartForMailboxAction` (admin manual action). Any domain that went through the **auto-provision flow** has Stalwart DKIM keys generated but those TXT records are never written to Cloudflare.

**Why coldbird.online has DKIM but coldbirds.online doesn't:**
`coldbird.online` was manually re-provisioned via the admin action (`provisionStalwartForMailboxAction`) which DOES include the DNS sync step. `coldbirds.online` was auto-provisioned only, so its DKIM TXT records were never pushed to Cloudflare.

---

## Architecture of the DNS sync

```
Stalwart domain register
  └─ Stalwart auto-generates DKIM keys (ed25519 + RSA)
  └─ Zone file available via x:Domain/get { properties: ["dnsZoneFile"] }

getStalwartDnsRecords(domainName)
  └─ JMAP x:Domain/query → find domainId
  └─ JMAP x:Domain/get dnsZoneFile
  └─ parseStalwartZoneFile → StalwartDnsRecord[]

syncStalwartDnsRecords(cfZoneId, records)
  └─ Filter out SPF (v=spf1) — preserve Azure-provided SPF
  └─ Upsert TXT/MX/CNAME to Cloudflare
  └─ Read-back verify all records written
```

---

## Fix 1: Forward fix — `provisionColdInfraMailbox`

**File:** `src/services/cold-infra-provision.service.ts`

Add DNS sync **after** `ensureStalwartDomain` succeeds, before `updateMailboxAdminFields`. Only on the **first mailbox for a domain** — but since `syncStalwartDnsRecords` is fully idempotent (upsert + read-back), it's safe to call on every mailbox provision. Calling it once per domain is preferred (check `imapHost` null = first time). But since it's idempotent, calling every time is fine.

**Location:** After `createStalwartAccount` succeeds and before `updateMailboxAdminFields`.

```typescript
// Sync Stalwart DNS records (DKIM TXT, MX) to Cloudflare
const domain = await findDomainCloudflareZoneById(domainId);
if (domain?.cloudflareZoneId) {
  const dnsResult = await getStalwartDnsRecords(domainPart);
  if (dnsResult.ok) {
    const filteredRecords = dnsResult.records.filter(
      (r) => !(r.type === "TXT" && r.content.startsWith("v=spf1"))
    );
    await syncStalwartDnsRecords(domain.cloudflareZoneId, filteredRecords);
    // DNS sync is best-effort — failure does NOT block mailbox provisioning.
    // The backfill script can re-sync if needed.
  }
}
```

**Note:** DNS sync is **best-effort** — a failure must not throw, because the mailbox creds are already written and the DNS can be re-synced later. Wrap in try/catch and log.

**Domain lookup:** `provisionColdInfraMailbox` already takes `mailboxId`. The mailbox DTO needs a `domainId` field. `findAdminMailboxById` must include `domain: { select: { id: true, cloudflareZoneId: true } }`.

---

## Fix 2: Backfill script

**File:** `scripts/backfill-stalwart-dkim.ts`

For all active COLD_INFRA domains:
1. Find domains with `cloudflareZoneId` not null and at least one non-deleted COLD_INFRA mailbox
2. For each domain, call `ensureStalwartDomain` (idempotent, registers if missing)
3. Call `getStalwartDnsRecords`
4. Filter SPF
5. Call `syncStalwartDnsRecords`
6. Report pass/fail per domain

Safe to re-run.

---

## Implementation order

1. [x] Create this plan
2. [ ] Fix `provisionColdInfraMailbox` — add DNS sync step (best-effort, non-blocking)
3. [ ] Create `scripts/backfill-stalwart-dkim.ts`
4. [ ] Run backfill against production: `npx tsx scripts/backfill-stalwart-dkim.ts --dry-run` first

---

## Locked decisions

- DNS sync is **best-effort** in provision — failure logs but does not block mailbox creation
- SPF TXT records are always filtered out (preserve Azure ACS SPF `include:spf.protection.outlook.com`)
- Backfill operates at domain level, not mailbox level (one DNS sync per domain is enough)
- Idempotent: all calls are safe to re-run
