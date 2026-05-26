# Plan: COLD_INFRA ARM-Safe Email Enforcement

## Problem

1. **At provisioning time**: `nick.saa@coldbird.online` was created in the DB. When `provisionColdInfraMailbox` calls `createSmtpUsername`, the dot in the local part either (a) violates the ARM path-parameter naming rules (`[a-zA-Z0-9-]` only) or (b) causes Azure body-payload validation to reject the request. The mailbox never reaches `CREATED` status.

2. **At creation time**: the form auto-generates `nipu.shah` (first.last) for all providers. For `COLD_INFRA`, dots in the local part will cause provisioning to fail. The problem must be prevented at the source.

---

## Decisions (locked)

- **ARM-safe rule**: local part must match `[a-zA-Z0-9-]+`. Any other character → replaced with `-`. Consecutive `-` collapsed. Leading/trailing `-` trimmed. Max 63 chars (Azure ARM resource name limit).
- **Shared utility** `toArmSafeLocalPart(email: string): string` lives in `src/lib/utils.ts` — importable by both frontend form and backend service.
- **At provision time**: if `emailAddress` is not ARM-safe, rename it in the DB atomically before calling Azure. Never silently mutate — collision with an active mailbox → throw (admin resolves manually). Collision with a soft-deleted mailbox → purge that tombstone then rename (mirrors existing `addMailbox` pattern).
- **At form time**: COLD_INFRA provider auto-generates an ARM-safe username; manual edits on COLD_INFRA are validated in real-time (inline error + submit blocked, not silent silencing).
- **No schema migration**; no new DB columns.

---

## ARM-safe utility

### `src/lib/utils.ts` — add `toArmSafeLocalPart`

```typescript
/**
 * Returns the local part of an email address sanitised for use as an
 * Azure ARM resource name ([a-zA-Z0-9-], max 63 chars).
 * E.g.  "nick.saa@coldbird.online" → "nick-saa"
 *       "mary_jane.watson@…"       → "mary-jane-watson"
 */
export function toArmSafeLocalPart(email: string): string {
  const local = email.split("@")[0] ?? email;
  return local
    .replace(/[^a-zA-Z0-9-]/g, "-")
    .replace(/-{2,}/g, "-")    // collapse consecutive hyphens
    .replace(/^-|-$/g, "")     // trim leading / trailing hyphens
    .slice(0, 63);             // Azure ARM max length
}
```

**Spec** (`src/lib/utils.spec.ts` or existing utils test):
- `"nick.saa@x.com"` → `"nick-saa"`
- `"mary_jane.watson@x.com"` → `"mary-jane-watson"`
- `"user@x.com"` → `"user"` (already safe, no change)
- `"-bad-@x.com"` → `"bad"` (trims leading/trailing hyphens)
- `"a".repeat(70) + "@x"` → result is max 63 chars
- `"...@x"` → `""` (fully stripped) — edge case that callers must guard against

---

## Phase 1 — Backend: rename-on-provision

### `src/repositories/admin.repository.ts` — add `updateMailboxEmailAddress`

```typescript
export async function updateMailboxEmailAddress(id: string, emailAddress: string) {
  return prisma.mailbox.update({ where: { id }, data: { emailAddress } });
}
```

### `src/services/cold-infra-provision.service.ts` — `provisionColdInfraMailbox`

Insert between "verify provision is COMPLETED" and "call createSmtpUsername":

```typescript
import { toArmSafeLocalPart } from "@/lib/utils";
import {
  findMailboxByEmail,
  purgeDeletedMailboxByEmail,
} from "@/repositories/mailbox.repository";
import { updateMailboxEmailAddress } from "@/repositories/admin.repository";

// ─── ARM-safe email rename ────────────────────────────────────────────────
const domainPart  = mailbox.emailAddress.split("@")[1] ?? "";
const safeLocal   = toArmSafeLocalPart(mailbox.emailAddress);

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

const result = await createSmtpUsername(
  provision.resourceGroup!,
  provision.acsName!,
  finalEmail,   // ← use renamed address
);
// …
await updateMailboxAdminFields(mailboxId, {
  smtpUsername: finalEmail,   // ← ditto
  // … rest unchanged
});
```

**Spec additions** (`src/services/cold-infra-provision.service.spec.ts`):

| Test | Setup | Assert |
|---|---|---|
| No rename when email is already ARM-safe | `emailAddress: "user@send.example.com"` | `updateMailboxEmailAddress` not called; `createSmtpUsername` called with original email |
| Renames when email has a dot | `emailAddress: "nick.saa@send.example.com"`, no collision | `updateMailboxEmailAddress("mbx-1", "nick-saa@send.example.com")`; `createSmtpUsername` called with `nick-saa@…` |
| Throws on collision with active mailbox | dot email, `findMailboxByEmail` returns active row | throws `"already taken"` |
| Purges soft-deleted tombstone then renames | dot email, `findMailboxByEmail` returns deleted row | `purgeDeletedMailboxByEmail` called; `updateMailboxEmailAddress` called |
| Throws when local part is empty after sanitisation | `emailAddress: "...@send.example.com"` | throws `"reduces to empty"` |

---

## Phase 2 — Frontend: COLD_INFRA form guard

### `src/components/mailboxes/create-mailbox-form.tsx`

#### 2a. Import `toArmSafeLocalPart`

```typescript
import { toArmSafeLocalPart } from "@/lib/utils";
```

#### 2b. Auto-generation effect — apply ARM sanitisation for COLD_INFRA

```typescript
useEffect(() => {
  if (selectedProfile && selectedDomain) {
    const parts = selectedProfile.name
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .map((p) => p.replace(/[^a-z0-9]/g, ""))
      .filter(Boolean);
    const raw = parts.length >= 2
      ? `${parts[0]}.${parts[parts.length - 1]}`
      : (parts[0] ?? "");
    const generated = provider === "COLD_INFRA"
      ? toArmSafeLocalPart(`${raw}@placeholder`)   // strips dots → hyphens
      : raw;
    setUsername(generated);
  } else {
    setUsername("");
  }
}, [selectedProfile?.id, selectedDomain?.id, provider]);
```

> Re-adds `provider` to the dep array so switching between locked provider domains (e.g. COLD_INFRA ↔ GSUITE) re-generates the appropriate format.

#### 2c. Real-time validation for COLD_INFRA manual input

Derive a boolean:
```typescript
const isArmInvalid =
  provider === "COLD_INFRA" &&
  !!username &&
  !/^[a-zA-Z0-9-]+$/.test(username);
```

Show an inline error below the username field (same position as the "already taken" message):
```tsx
{isArmInvalid && (
  <p className="flex items-center gap-1 text-sm text-amber-600">
    <IconAlertTriangle className="size-3.5" />
    COLD_INFRA usernames may only contain letters, numbers, and hyphens.
  </p>
)}
```

Add `!isArmInvalid` to `canSubmit`:
```typescript
const canSubmit =
  customerId && domainId && profileId && username && !!provider &&
  !isArmInvalid &&
  (provider === "MICROSOFT365" || provider === "COLD_INFRA" || !!password) &&
  !usernameExists && !checkingUsername;
```

---

## Files to create / modify

| File | Change |
|---|---|
| `src/lib/utils.ts` | Add `toArmSafeLocalPart` |
| `src/lib/azure-communication.ts` | Replace inline sanitisation with `toArmSafeLocalPart` |
| `src/repositories/admin.repository.ts` | Add `updateMailboxEmailAddress` |
| `src/repositories/admin.repository.spec.ts` | 1 new test for `updateMailboxEmailAddress` |
| `src/services/cold-infra-provision.service.ts` | Rename-on-provision guard in `provisionColdInfraMailbox` + new imports |
| `src/services/cold-infra-provision.service.spec.ts` | 5 new tests (see table above); update existing success test mock to include `updateMailboxEmailAddress` |
| `src/components/mailboxes/create-mailbox-form.tsx` | ARM-safe auto-gen + `isArmInvalid` validation + `canSubmit` update |
| `src/components/mailboxes/mailboxes.spec.tsx` | Tests for COLD_INFRA ARM-safe auto-gen + isArmInvalid inline error |

---

## Edge cases

| Scenario | Behaviour |
|---|---|
| Email already ARM-safe (`user@domain`) | `safeEmail === mailbox.emailAddress` → skip rename, no DB write |
| Email has dot (`nick.saa@…`) | Rename to `nick-saa@…`; update DB before Azure call |
| Email has underscore (`nick_saa@…`) | Rename to `nick-saa@…` |
| Email has multiple adjacent special chars (`a..b@…`) | `a--b` → collapsed → `a-b` |
| Email has leading/trailing special char (`.nick@…`) | Trimmed → `nick` |
| Local part completely stripped (only dots/dashes: `...@…`) | `safeLocal === ""` → throw; admin must fix manually |
| Local part > 63 chars after sanitise | Truncated to 63 chars |
| ARM-safe email already taken (active) | Throw `"already taken"` — admin resolves naming conflict |
| ARM-safe email taken by soft-deleted mailbox | Purge tombstone → rename → proceed |
| `provisionColdInfraMailbox` called twice on same mailbox | Second call: email is already ARM-safe → rename is no-op |
| Form: user types `nick.doe` with COLD_INFRA provider | Inline amber warning + submit blocked |
| Form: user types `nick-doe` with COLD_INFRA provider | Valid — no warning |
| Form: locked COLD_INFRA domain, auto-generated name has dot | Effect replaces dots with hyphens (`nipu-shah`) |
| Form: switch from GSUITE domain to COLD_INFRA domain | `provider` dep triggers re-generation with ARM-safe format |

---

## Validation checklist

- [ ] `npx jest "cold-infra-provision|azure-communication|admin.repository|mailboxes.spec" --no-coverage` — all pass
- [ ] `npx tsc --noEmit` — zero errors in modified files
- [ ] Manual: `nick.saa@coldbird.online` PENDING mailbox → click "Create Mailbox on Azure" → no error, DB email becomes `nick-saa@coldbird.online`, status → CREATED
- [ ] Manual: COLD_INFRA form → select profile "Nipu Shah" → username auto-fills `nipu-shah`
- [ ] Manual: COLD_INFRA form → manually type `my.name` → amber warning visible, Create Mailbox button disabled
