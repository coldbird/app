# Fix: ACS SmtpUsername Not Created for Non-coldbirds.online Domains

**Status:** Hotfix applied in Azure (live) — code fix required to prevent recurrence  
**Severity:** P0 — all warmup emails from `coldbirds.shop`, `cold-birds.online`, `coldbirdss.online`, `coolbirds.online`, `coldbird.online`, `coldbird.xyz` are silently temp-failing

---

## What Broke

Every email sent by the Stalwart SMTP proxy from a non-`coldbirds.online` sender domain was rejected by Azure with:

```
535 5.7.3 Authentication unsuccessful
https://aka.ms/EXOSmtpErrors
```

Proxy log sample:
```
ERROR from=dharm-kumar@coldbirds.shop rcpt=[nikunjsoni9024@gmail.com]:
  AUTH password: expected 235, got: 535 5.7.3 Authentication unsuccessful.
ERROR from=rahul-kumar@cold-birds.online rcpt=[dharmkumar924@outlook.com]:
  AUTH password: expected 235, got: 535 5.7.3 Authentication unsuccessful.
```

Stalwart responds to the proxy's `451` with a retry schedule (3-day expiry window), so messages are **queued, not lost** — but they will expire on **2026-05-31** if the code fix is not deployed before then.

---

## How ACS SMTP Relay Auth Works (Critical Background)

The Stalwart pod's `smtp-auth-proxy` sidecar connects to `smtp.azurecomm.net:587` using:

| AUTH field | Value |
|---|---|
| **Username** | The exact MAIL FROM address, e.g. `dharm-kumar@coldbirds.shop` |
| **Password** | Client secret of the `coldbirds-smtp` Entra ID app |

Azure then does a lookup:
> "Does the `SmtpUsernames` registry on the linked ACS resource (`coldbirds-acs-<hash>`) contain an entry whose `username` matches this MAIL FROM address?"

If no entry exists → `535`. Entry exists → `235`.

The `SmtpUsername` is NOT the same as `SenderUsername`:
- **`SenderUsername`** lives on the Email Service domain (`coldbirds-ecs-<hash>`) — controls what `MAIL FROM` is valid at the domain level.
- **`SmtpUsername`** lives on the Communication Services resource (`coldbirds-acs-<hash>`) — controls which addresses are allowed to authenticate via SMTP relay.

**Both** must exist for a mailbox to relay mail. The app's `provisionColdInfraMailbox` correctly calls both `createSmtpUsername` and `createSenderUsername`. The issue is about *when* that happens.

---

## Root Cause

### The Affected Mailboxes Were Never Run Through `provisionColdInfraMailbox`

The mailboxes on `coldbirds.shop`, `cold-birds.online`, `coldbirdss.online`, `coolbirds.online`, `coldbird.online`, and `coldbird.xyz` exist in Stalwart and can receive mail (IMAP works), but their `SmtpUsername` entries on `coldbirds-acs-76662a08` were never created.

Confirmed via Azure REST API — `SmtpUsernames` on `coldbirds-acs-76662a08` before the hotfix:

| Domain | Entries |
|---|---|
| `coldbirds.online` | ✅ 10 senders — all present |
| `coldbirds.shop` | ❌ 0 entries |
| `cold-birds.online` | ❌ 0 entries |
| `coldbirdss.online` | ❌ 0 entries |
| `coolbirds.online` | ❌ 0 entries |
| `coldbird.online` | ❌ 0 entries |
| `coldbird.xyz` | ❌ 0 entries |

### Secondary Bug: `"The username is not available."` is Treated as Success

In `src/lib/azure-communication.ts`, `createSmtpUsername()` silently swallows this error:

```typescript
// lines ~495-500 in azure-communication.ts
if (
  msg.includes("The username cannot be changed after creation") ||
  msg.includes("The username is not available.")  // ← THIS IS A REAL FAILURE
  // ...
) {
  return { ok: true, data: undefined };
}
```

`"The username is not available."` is NOT an idempotency signal — it means the username string is **globally reserved** in Azure's namespace (typically by a deleted or orphaned resource in another subscription). If this error occurs, the SmtpUsername is NOT created and the mailbox **will never be able to relay mail**, but `provisionColdInfraMailbox` succeeds silently.

Three confirmed permanently-conflicted usernames found during hotfix:
- `nikunj-shah@cold-birds.online`
- `mukul-soni@cold-birds.online`
- `nipu-shah@coldbird.online`

---

## Hotfix Already Applied (Azure — Live)

58 missing `SmtpUsername` entries were created manually via Azure REST API on `coldbirds-acs-76662a08` for all 6 affected domains × 10 senders. The hotfix script is at:

```
/Users/soni/work/elitale/coldbirds/stalwart/deploy/bootstrap.sh
# or the one-off script at: /tmp/fix-acs-smtp-usernames.sh (already run)
```

**Verification** — SMTP AUTH now succeeds for all previously-failing addresses:
```
OK dharm-kumar@coldbirds.shop
OK rahul-kumar@cold-birds.online
OK nipu-shah@coldbirdss.online
OK virendra-shah@coolbirds.online
OK nikunj-soni@coldbird.xyz
OK dharm-kumar@coldbird.online
```

Messages currently in Stalwart's retry queue will deliver automatically on the next retry cycle (every ~15 min). They expire **2026-05-31** — deploy the code fix before then to avoid re-running the hotfix for any new mailboxes created in the meantime.

---

## Code Fixes Required

### Fix 1 — Re-run provisioning for all existing under-provisioned mailboxes

The existing `COLD_INFRA` mailboxes on the 6 affected domains need `provisionColdInfraMailbox` called on them (idempotent — it checks-before-create). 

**Option A (admin action):** Run `provisionColdInfraMailboxAction(mailboxId)` for each affected mailbox via admin panel.

**Option B (script):** Add a one-off migration script `scripts/backfill-smtp-usernames.ts`:

```typescript
// scripts/backfill-smtp-usernames.ts
// Find all COLD_INFRA mailboxes in CREATED/ACTIVE status and re-run provisionColdInfraMailbox
// provisionColdInfraMailbox is fully idempotent — safe to run on already-provisioned mailboxes
```

The domains to target:
```
coldbirds.shop, cold-birds.online, coldbirdss.online,
coolbirds.online, coldbird.online, coldbird.xyz
```

---

### Fix 2 — Treat `"The username is not available."` as a Hard Failure

**File:** `src/lib/azure-communication.ts`  
**Function:** `createSmtpUsername`

Remove `"The username is not available."` from the idempotency-success block:

```typescript
// BEFORE (incorrect — silently swallows a real failure)
if (
  msg.includes("The username cannot be changed after creation") ||
  msg.includes("The username is not available.") ||
  msg.includes("already exists")
) {
  return { ok: true, data: undefined };
}

// AFTER (correct — only swallow true idempotency signals)
if (
  msg.includes("The username cannot be changed after creation") ||
  msg.includes("already exists")
) {
  return { ok: true, data: undefined };
}
// "The username is not available." propagates as { ok: false, error: msg }
// which will throw in provisionColdInfraMailbox and surface to the admin/Lambda
```

**Spec to add** in `cold-infra-provision.service.spec.ts` (existing describe block):

```typescript
it("throws when SmtpUsername is globally reserved (username not available)", async () => {
  mockCreateSmtpUsername.mockResolvedValue({
    ok: false,
    error: "The username is not available.",
  });
  await expect(provisionColdInfraMailbox("mbx-1")).rejects.toThrow(
    "Failed to create SMTP username"
  );
});
```

---

### Fix 3 — Add SmtpUsername Health Check to Admin / Mailbox Status

When a mailbox is `ACTIVE` but its `SmtpUsername` doesn't exist on ACS, email sending will fail silently. Consider adding a health check flag (e.g., `smtpUsernameCreatedAt`) to the `Mailbox` model or reusing `senderUsernameCreated` to gate warmup scheduling.

> **Note:** The DB column `senderUsernameCreated` already exists on `Mailbox`. Consider adding `smtpUsernameCreated` alongside it (separate concern, separate Azure resource).

---

## Azure Resource Reference

| Resource | Type | Purpose |
|---|---|---|
| `coldbirds-acs-76662a08` | Communication Services | SMTP relay credential store — SmtpUsernames must be here |
| `coldbirds-ecs-76662a08` | Email Services | Domain + SenderUsername registry |
| `coldbirds-smtp` (AppId `7e586fce-e510-4ec3-a90b-9b046d9d41ef`) | Entra ID App | Auth identity for Stalwart proxy → ACS |
| Resource group | `coldbirds-rg-76662a08` | Contains both resources above |

The `coldbirds-smtp` Entra ID app client secret is stored in `ACS_SMTP_PASSWORD` on the Stalwart pod. This is NOT the same as the `listKeys` access key returned by `az rest POST .../listKeys` — those are for the Azure SDK, not SMTP.

---

## Permanently Unregisterable Usernames

Three sender addresses cannot be registered on `coldbirds-acs-76662a08` due to a global Azure namespace conflict (reserved by a deleted resource):

| Address | Error |
|---|---|
| `nikunj-shah@cold-birds.online` | `"The username is not available."` |
| `mukul-soni@cold-birds.online` | `"The username is not available."` |
| `nipu-shah@coldbird.online` | `"The username is not available."` |

These three senders **cannot relay mail via the Stalwart proxy**. Options:
1. Rename those mailboxes to a different local part (e.g. `nikunj-shah2`) — the ARM-safe rename flow in `provisionColdInfraMailbox` handles this
2. Accept them as broken and exclude from warmup scheduling
3. Create a new ACS resource for these domains and update the Stalwart proxy's `SmtpUsername` config to point there

---

## Files to Change

| File | Change |
|---|---|
| `src/lib/azure-communication.ts` | Fix 2: remove `"username is not available"` from success block |
| `src/services/cold-infra-provision.service.ts` | No change needed (correctly calls createSmtpUsername) |
| `src/services/cold-infra-provision.service.spec.ts` | Add spec for Fix 2 |
| `scripts/backfill-smtp-usernames.ts` | New: Fix 1 backfill script (one-off, can be deleted after run) |
