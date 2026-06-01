# Cold Infra — System Mailboxes (bounce / postmaster / noreply-dmarc)

> **Locked product decisions**
> - On every cold-infra domain, auto-create 3 mailboxes: `bounce@`, `postmaster@`, `noreply-dmarc@`
> - Fully real mailboxes: Azure SMTP username **+** ACS sender username **+** Stalwart account **+** `Mailbox` DB row
> - Passwords are stored and visible to admin (same fields as regular mailboxes)
> - **Counted in billing** (regular `COLD_INFRA` rows; no special-casing in billing service)
> - Visible to the end user in the mailbox list with a "System" badge
> - Hidden from: spam-test runner, booking mailbox picker
> - Admin sees a read-only "✅ System mailboxes created" indicator on the provision detail
> - Out of scope: rewriting Stalwart-generated DMARC `rua=` to point at `noreply-dmarc@` (separate follow-up)

---

## Architecture summary

```
stepAssigningRole (last provisioning step)
    ↓
markColdInfraCompleted(provision.id)
    ↓
createSystemMailboxRecords(provision)        ← NEW
    • upsert one shared VirtualProfile per customer (firstName="System", lastName="Mailbox")
    • insert 3 Mailbox rows (PENDING, isSystem=true, password=<random>)
    • set provision.systemMailboxesCreated = true
    ↓
(returned to advance route as part of pendingMailboxIds)
    ↓
Lambda dispatch calls provisionColdInfraMailbox for each
    → no code change: existing path creates Azure SMTP + sender + Stalwart account
    ↓
autoConfirmProvisionedMailbox → status = ACTIVE
```

---

## Phase 1 — Schema

### 1.1 Migration: `add_system_mailbox_fields`

```prisma
model Mailbox {
  // ...existing fields...
  isSystem Boolean @default(false)  // bounce/postmaster/noreply-dmarc auto-created with domain
}

model ColdInfraProvision {
  // ...existing fields...
  systemMailboxesCreated Boolean @default(false)  // DB rows created (not necessarily provisioned)
}
```

**Guidelines:**
- Additive only. No data backfill in the migration itself (backfill script handles it).
- Do **NOT** add an index on `isSystem` — 3 rows per domain, never the hot path.
- Run `npx prisma migrate dev --name add_system_mailbox_fields`. **Never** `migrate reset`.

---

## Phase 2 — Repository layer

### 2.1 `src/repositories/cold-infra.repository.ts`

Add these exports:

```ts
const SYSTEM_LOCAL_PARTS = ["bounce", "postmaster", "noreply-dmarc"] as const;
type SystemLocalPart = typeof SYSTEM_LOCAL_PARTS[number];

export async function markSystemMailboxesCreated(provisionId: string): Promise<void>

export async function createSystemMailboxRecords(input: {
  readonly provisionId: string;
  readonly customerId: string;
  readonly domainId: string;
  readonly domainName: string;
}): Promise<{ readonly createdCount: number; readonly skippedCount: number }>
```

**`createSystemMailboxRecords` guidelines:**
- Wrap in `prisma.$transaction`.
- **Upsert** one shared VirtualProfile per customer:
  ```ts
  // Use a stable lookup: findFirst by customerId + firstName="System" + lastName="Mailbox"
  // (VirtualProfile has no @unique constraint to use upsert on)
  ```
  Reuse across all domains of that customer.
- For each of the 3 local parts, build `email = "${localPart}@${domainName}"`.
- Check `findMailboxByEmail` first — if a row already exists (even soft-deleted), **skip and log**. Do not touch user-created mailboxes.
- Generate password per mailbox: `randomBytes(16).toString("hex")`. Set `password` field. Other SMTP/IMAP fields stay null — `provisionColdInfraMailbox` fills them.
- Insert with: `provider: "COLD_INFRA"`, `status: "PENDING"`, `isSystem: true`, `domainId`, `virtualProfileId`, `password`, `emailAddress`.
- Set `markSystemMailboxesCreated` at end of the transaction.
- Return counts for logging.

**Do NOT:**
- Pre-fill `smtpHost` / `smtpUsername` etc. — the existing `updateMailboxAdminFields` call in `provisionColdInfraMailbox` does that.
- Set `adminConfirmed = true` — `autoConfirmProvisionedMailbox` handles it.

### 2.2 `src/repositories/cold-infra.repository.spec.ts`

Co-located tests (TDD, write FIRST):
- creates 3 mailboxes + 1 VP on first call
- reuses existing VP if one matches `firstName=System, lastName=Mailbox, customerId=…`
- idempotent: re-running with `bounce@` already existing skips that one, creates the other 2
- skips ALL when a soft-deleted row exists with that email (log warning, don't touch tombstone)
- sets `systemMailboxesCreated = true` on the provision

---

## Phase 3 — Service hook

### 3.1 `src/services/cold-infra-provision.service.ts`

Modify only `stepAssigningRole`:

```ts
async function stepAssigningRole(provision: ProvisionDTO, at: string): Promise<ProvisionDTO> {
  await appendStepLog(provision.id, { step: "COMPLETED", status: "ok", at });
  await markColdInfraCompleted(provision.id);

  // Create system mailbox rows. Failure here MUST NOT fail the provision —
  // the user's primary mailboxes still need to come online. Logged + Sentry.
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
    Sentry.captureException(err);
  }

  return { ...provision, status: "COMPLETED" };
}
```

**Guidelines:**
- Add `systemMailboxesCreated` to `ProvisionDTO` type (mirror Prisma field).
- Add `systemMailboxesCreated` to the `findColdInfraByDomain` repo select (currently returns all by default `findUnique`, so just type widening is needed).
- The `pendingMailboxIds` returned by the advance route will now include the 3 new rows on the same dispatch cycle — Lambda will provision them without any further change.

### 3.2 `cold-infra-provision.service.spec.ts`

Add to existing `describe("ASSIGNING_ROLE → COMPLETED")`:
- calls `createSystemMailboxRecords` when `systemMailboxesCreated: false`
- skips it when `systemMailboxesCreated: true`
- swallows errors from `createSystemMailboxRecords` (provision still becomes COMPLETED)
- mock the repo function — no DB

---

## Phase 4 — User/UI exclusion filters

These are the only places that must filter system mailboxes OUT:

### 4.1 Spam test scheduler
- File: locate via `grep "from.*mailbox" src/services/spam-test*`
- Add `isSystem: false` to the where-clause that enumerates eligible mailboxes for scheduled spam tests.

### 4.2 Booking picker (user-facing mailbox dropdown)
- File: `src/repositories/booking.repository.ts` or the booking action's "list my mailboxes" query.
- Add `isSystem: false` to that specific list query only.

### 4.3 DO NOT filter
- Billing (`extractMailboxCounts`) — system mailboxes ARE billable per product decision.
- Health-check / connection-check crons — keep monitoring them.
- Admin mailbox list — admin sees everything.
- User's mailbox list — user sees them with a badge (see Phase 5).

**Guidelines:**
- Search first: `grep -rn "provider.*COLD_INFRA" src/services src/repositories` and audit each call site. Decision matrix for each hit: counts toward billing? include. Sends user email? exclude.
- Each filter change requires a spec assertion that a fixture with `isSystem: true` is excluded.

---

## Phase 5 — UI changes

### 5.1 User-facing mailbox list
- In whichever component renders the user's mailbox table row, when `mailbox.isSystem === true` render a small neutral badge: `System`.
- No filtering. No special sort.

### 5.2 Admin provision detail
- File: the cold-infra admin panel detail view (search via `grep "azureDomainName.*Provision\|coldInfra.*detail"`).
- Add a single read-only line with a check icon:
  ```
  ✅ System mailboxes created   (bounce, postmaster, noreply-dmarc)
  ```
  Sourced from `provision.systemMailboxesCreated`. When `false`, render as a muted ☐ outline.

### 5.3 Admin mailbox detail
- The existing password-display section automatically works because `password` column is set during `createSystemMailboxRecords`.
- Optional: add an "Auto-created system mailbox" note next to the email when `isSystem`.

### 5.4 Type updates
- Add `isSystem: boolean` and `systemMailboxesCreated: boolean` to relevant DTO types in `src/types/`.
- Update Zod schemas in `src/lib/validators/` if `Mailbox` shape is validated.

---

## Phase 6 — Backfill script

### 6.1 `scripts/backfill-system-mailboxes.ts`

```
For every ColdInfraProvision where status = COMPLETED:
  1. If systemMailboxesCreated = true AND all 3 expected emails exist → skip
  2. Otherwise call createSystemMailboxRecords(...) — it's idempotent
  3. Log per-domain: created N, skipped M (already present), errors
Supports --dry-run
```

**Guidelines:**
- Reuse `createSystemMailboxRecords` from the repository — do not duplicate logic.
- Do NOT directly call Azure or Stalwart from the backfill. The dispatch cron will pick up the new `PENDING` rows on its next run (default 15 min) and provision them.
- If user wants immediate provisioning per backfilled domain, add a `--enqueue` flag that calls the SQS dispatch directly. Default = false.
- Print final summary: `X provisions processed, Y mailboxes created, Z skipped, W errors`.
- Exit non-zero only on script-level errors (DB connection), not per-mailbox skips.

---

## Phase 7 — Verification checklist

Before marking complete:

- [ ] `npx prisma migrate dev --name add_system_mailbox_fields` ran (no reset)
- [ ] `npx tsc --noEmit && npx eslint src && npx jest --silent | tail` clean
- [ ] New repo function has spec; provision service spec has new assertions
- [ ] Manually run backfill in dev with `--dry-run` against a seeded COMPLETED provision
- [ ] Trigger one fresh cold-infra provision end-to-end and verify:
  - 3 system mailboxes exist in DB with `isSystem=true`, `password` set
  - All 3 reach `status=ACTIVE` after the next dispatch cycle
  - All 3 have `smtpPassword` (Stalwart) and `senderUsernameCreated=true`
  - `provision.systemMailboxesCreated = true`
- [ ] User mailbox list shows them with `System` badge
- [ ] Booking dropdown does NOT show them
- [ ] Spam test config does NOT pick them up
- [ ] Billing run includes them in the COLD_INFRA count

---

## Implementation order (TDD, bottom-up)

1. Migration → run dev migration
2. `cold-infra.repository.spec.ts` — write failing tests for `createSystemMailboxRecords`
3. `cold-infra.repository.ts` — implement until green
4. `cold-infra-provision.service.spec.ts` — extend ASSIGNING_ROLE tests
5. `cold-infra-provision.service.ts` — wire the hook
6. UI exclusion filters (Phase 4) + co-located specs
7. UI display (Phase 5)
8. Backfill script (Phase 6) — run with `--dry-run` first
9. Phase 7 checklist

---

## Files touched (final list)

| File | Change |
|---|---|
| `prisma/schema.prisma` | +2 boolean fields |
| `prisma/migrations/<ts>_add_system_mailbox_fields/migration.sql` | generated |
| `src/repositories/cold-infra.repository.ts` | +2 functions, +constant |
| `src/repositories/cold-infra.repository.spec.ts` | new tests |
| `src/services/cold-infra-provision.service.ts` | hook in `stepAssigningRole`, widen `ProvisionDTO` |
| `src/services/cold-infra-provision.service.spec.ts` | new assertions |
| spam-test service (TBD path) + spec | `isSystem: false` filter |
| booking repository (TBD path) + spec | `isSystem: false` filter |
| user mailbox list component | `System` badge when `isSystem` |
| admin cold-infra provision detail component | `systemMailboxesCreated` indicator |
| `src/types/*.types.ts` | `isSystem`, `systemMailboxesCreated` |
| `scripts/backfill-system-mailboxes.ts` | new |
