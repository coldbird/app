# Plan: Auto-Provision coldInfra Mailboxes via SQS + Lambda

**Status:** Ready to implement (revised v2)

---

## Problem Statement

Currently, cold infra mailbox provisioning is 100% manual:
- Admin watches Azure state machine, clicks "Confirm & Start Warmup"
- If it's a new domain, Azure needs 8 steps + DNS propagation wait

This plan automates the entire flow from "PENDING `COLD_INFRA` mailbox on a propagated Cloudflare domain" to "ACTIVE confirmed mailbox" — using the same SQS+Lambda fan-out pattern already established for mailbox connection checks (`MailboxConnectCheckQueue`).

---

## Eligibility Conditions

A domain is eligible for auto-provisioning when **all** are true:

| Condition | DB field | Value |
|-----------|----------|-------|
| Not soft-deleted | `Domain.deletedAt` | NULL |
| DNS propagated | `Domain.nameserverStatus` | `"ACTIVE"` |
| Managed by our Cloudflare | `Domain.cloudflareZoneId` | NOT NULL |
| Has ≥1 pending coldInfra mailbox | `Mailbox.provider = COLD_INFRA AND Mailbox.status = PENDING AND Mailbox.deletedAt IS NULL` | ≥ 1 row |
| `ColdInfraProvision` row exists for domain | — | yes |

> **Idempotency note (revised from v1):** We intentionally do **not** filter out domains currently in "active mid-flight" states (`CREATING_RESOURCE_GROUP`, `ADDING_DOMAIN`, `VERIFYING_DOMAIN`, etc.). The state machine and Azure/Stalwart wrappers are already idempotent (check-before-create). Excluding mid-flight states caused a dead-domain bug: a `VERIFYING_DOMAIN` domain that exhausts the SQS DLQ would never be re-enqueued because the cron would skip it. With idempotency, duplicate messages are harmless (wasted compute, no data corruption), and slow DNS gets continually retried.

---

## State Machine (recap)

```
PENDING
  └─ [new customer] → CREATING_RESOURCE_GROUP → CREATING_EMAIL_SERVICE
  └─ [existing customer] → CREATING_EMAIL_SERVICE (directly — fixed today)
       ↓
   ADDING_DOMAIN → VERIFYING_DOMAIN (DNS TXT poll, slow)
       ↓
   CREATING_ACS → LINKING_DOMAIN → ASSIGNING_ROLE → COMPLETED

   FAILED ─── advanceProvisionStep() auto-resets FAILED → PENDING on entry
```

**Important:** `advanceProvisionStep` internally resets `FAILED → PENDING`, so the Lambda will essentially never see `FAILED` from the advance API. Transient errors in `stepPending` (Azure RBAC lag) return `{ status: "PENDING", errorMessage }` — Lambda should treat as "keep looping".

Per-mailbox after `COMPLETED`:
```
provisionColdInfraMailbox(mailboxId)
  → createSmtpUsername (Azure ACS)
  → createSenderUsername (Azure ECS)
  → ensureStalwartDomain + createStalwartAccount
  → updateMailboxAdminFields (SMTP/IMAP creds)
  → updateMailboxStatusAdmin(CREATED)

confirmMailboxAdmin(mailboxId, serverConfig)
  → adminConfirmed = true, status = ACTIVE
```

---

## Architecture

```
EventBridge (every 15 min)
    ↓
ColdInfraAutoProvisionDispatch Lambda
    ↓ HTTP
POST /api/cron/cold-infra-provision/dispatch
    → finds eligible domains, enqueues 1 SQS msg per domain
    ↓
ColdInfraAutoProvisionQueue (standard)
    ↓ 1 message per Lambda invocation
ColdInfraAutoProvision Lambda (polling loop, up to 9 min)
    │
    ├─ POST /advance { domainId } → { status }
    │     COMPLETED               → break, go to provisioning
    │     VERIFYING_DOMAIN        → sleep 30s, loop
    │     PENDING (with err)      → sleep 10s, loop
    │     other active states     → sleep 5s, loop
    │
    ├─ for each PENDING mailbox:
    │     POST /provision-mailbox { mailboxId }
    │     → provisionColdInfraMailbox + autoConfirm
    │
    └─ if time budget exhausted → batchItemFailure (SQS will redeliver)
```

> **Why per-mailbox endpoint instead of bulk?** With N mailboxes × ~10 s of Azure+Stalwart calls each, a bulk endpoint can easily exceed Node's default 30 s fetch timeout. Per-mailbox keeps each HTTP call short.

---

## Retry Strategy

| Parameter | Value | Reasoning |
|---|---|---|
| Lambda timeout | 10 min | AWS hard max is 15 min |
| Internal loop budget | 9 min | Reserve 1 min for graceful drain |
| Loop delay (active steps) | 5 s | Azure responds in seconds |
| Loop delay (PENDING w/err) | 10 s | RBAC propagation settles in <30 s |
| Loop delay (VERIFYING_DOMAIN) | 30 s | DNS propagation; don't hammer Azure |
| SQS visibility timeout | 12 min | > Lambda timeout |
| DLQ max retries | 3 | Primary retry is the 15-min cron |
| Cron cadence | 15 min | Primary retry mechanism |
| Per-call fetch timeout | 90 s | Each advance/provision call finishes well under this |

---

## Files

### New

| File | Role |
|---|---|
| `src/types/cold-infra-auto-provision.types.ts` | SQS message + API request/response types |
| `src/app/api/cron/cold-infra-provision/dispatch/route.ts` | Scan + enqueue |
| `src/app/api/cron/cold-infra-provision/advance/route.ts` | One-step state machine advance |
| `src/app/api/cron/cold-infra-provision/provision-mailbox/route.ts` | Provision + auto-confirm single mailbox |
| `src/cron/cold-infra-auto-provision-dispatch.ts` | Lambda: calls dispatch API |
| `src/cron/cold-infra-auto-provision.ts` | Lambda: polling loop + batchItemFailures |

### Modified

| File | Change |
|---|---|
| `src/repositories/cold-infra.repository.ts` | Add `findDomainsEligibleForAutoProvision()` + `findPendingColdInfraMailboxIdsByDomain(domainId)` |
| `src/services/cold-infra-provision.service.ts` | Add `autoConfirmProvisionedMailbox(mailboxId)` |
| `sst.config.ts` | Add queue + DLQ + consumer subscription + dispatch cron + env var + SQS Send IAM |
| `.env` / `.env.example` | Add `COLD_INFRA_AUTO_PROVISION_QUEUE_URL` |

### Spec files (TDD, co-located)

- Extend `src/repositories/cold-infra.repository.spec.ts`
- Extend `src/services/cold-infra-provision.service.spec.ts`
- New: route specs for `dispatch`, `advance`, `provision-mailbox`
- New: `src/cron/cold-infra-auto-provision.spec.ts` (mock fetch + SQS event; full loop + budget exhaustion + batchItemFailure)

---

## SQS Message Type

```typescript
// src/types/cold-infra-auto-provision.types.ts
export type ColdInfraAutoProvisionMessage = {
  readonly domainId: string;
  readonly domainName: string;
  readonly enqueuedAt: string;
};
```

---

## API Contract

All routes protected by `Authorization: Bearer ${CRON_SECRET}`.

### POST /api/cron/cold-infra-provision/dispatch
- Body: none
- 200: `{ enqueued: number; domains: string[] }`

### POST /api/cron/cold-infra-provision/advance
- Body: `{ domainId: string }`
- 200: `{ status: ColdInfraStatus; errorMessage: string | null; pendingMailboxIds: string[] }`
  - `pendingMailboxIds` returned only when `status === "COMPLETED"` so Lambda doesn't need a separate listing call

### POST /api/cron/cold-infra-provision/provision-mailbox
- Body: `{ mailboxId: string }`
- 200: `{ ok: true }`
- 4xx/5xx: `{ ok: false; error: string }` — Lambda logs but does **not** batchItemFailure (mailbox stays PENDING; next 15-min cron retries)

---

## Auto-confirm wrapper

```typescript
// src/services/cold-infra-provision.service.ts
export async function autoConfirmProvisionedMailbox(mailboxId: string): Promise<void> {
  await provisionColdInfraMailbox(mailboxId); // writes creds + status=CREATED
  const m = await findAdminMailboxById(mailboxId);
  if (!m) throw new Error(`Mailbox ${mailboxId} not found after provisioning`);
  await confirmMailboxAdmin(mailboxId, {
    smtpHost: m.smtpHost!, smtpPort: m.smtpPort!,
    smtpUsername: m.smtpUsername!, smtpPassword: m.smtpPassword!,
    imapHost: m.imapHost!, imapPort: m.imapPort!,
    imapUsername: m.imapUsername!, imapPassword: m.imapPassword!,
  });
}
```

> Does **not** connect to sequencer or start warmup — those remain explicit admin actions.

---

## Implementation Order (bottom-up, TDD)

1. Types
2. Repository queries (spec first)
3. Service: `autoConfirmProvisionedMailbox` (spec first)
4. API routes: advance → provision-mailbox → dispatch (spec first each)
5. Lambda: consumer (spec first — mock fetch + SQS event; budget exhaustion)
6. Lambda: dispatch (thin HTTP caller)
7. SST infrastructure + IAM
8. `.env` placeholder

---

## Edge Cases

| Case | Handling |
|---|---|
| Domain already COMPLETED, mailboxes still PENDING | Eligible → advance returns COMPLETED + IDs → Lambda provisions each |
| Provision FAILED inside advanceProvisionStep | Function auto-resets FAILED→PENDING; Lambda just loops |
| VERIFYING_DOMAIN stuck (DNS slow) | Lambda exits with batchItemFailure → cron re-enqueues every 15 min indefinitely |
| Mailbox already CREATED/ACTIVE | Repo filter `status = PENDING` excludes |
| `provisionColdInfraMailbox` partial failure | Endpoint 5xx; Lambda logs; mailbox stays PENDING; next cron retries |
| Duplicate SQS messages | All steps idempotent (Azure GET-before-create; `ensureStalwartDomain` no-ops if exists) |
| Soft-deleted domain/mailbox | Excluded by `deletedAt IS NULL` |
| Non-cold-infra mailbox on cloudflare domain | Excluded by `provider = COLD_INFRA` |

---

## Changes from v1

| # | v1 | v2 (fix) | Why |
|---|---|---|---|
| 1 | `provider = SMTP` | **`provider = COLD_INFRA`** | `SMTP` enum value is for user-added external mailboxes; `COLD_INFRA` is the correct enum |
| 2 | No `deletedAt` filter | Added on Domain + Mailbox | Soft-deleted rows would otherwise be picked up |
| 3 | Eligibility excluded active mid-flight states | Removed | Caused dead-domain bug: DLQ-exhausted `VERIFYING_DOMAIN` would never re-enqueue |
| 4 | Bulk `/provision-mailboxes` route | Split to per-mailbox `/provision-mailbox` | Bulk could exceed Node fetch timeout for 10+ mailboxes |
| 5 | Treated FAILED from advance as batchItemFailure | Lambda loops on FAILED | `advanceProvisionStep` internally resets FAILED→PENDING |
| 6 | New file `cold-infra-auto-provision.repository.ts` | Add to existing `cold-infra.repository.ts` | Cohesion; avoid file sprawl |
| 7 | DLQ retries = 24 | Reduced to 3 | Primary retry is the 15-min cron, not SQS redelivery |
| 8 | 60-iteration loop | 9-minute time budget | Survives variable delays; clearer reasoning |
| 9 | Confirm logic inline in route | Extracted to `autoConfirmProvisionedMailbox` service | Testability; reuse |
| 10 | Lambda made separate `/listing` call after COMPLETED | `/advance` returns `pendingMailboxIds` when COMPLETED | Saves a round-trip |
