# Plan: Stalwart Mail Server Integration

## Decisions (locked)

- **Stalwart deployment:** One shared instance at `mail.coldbirds.com` (multi-tenant)
- **Inbound / IMAP:** Stalwart handles MX, IMAP, mailbox storage
- **Outbound / SMTP:** ACS (`smtp.azurecomm.net`) — unchanged from current flow
- **Stalwart→ACS relay:** Global Stalwart server config (one-time ops task, not per-domain code)
- **Stalwart API auth:** HTTP Basic auth (`STALWART_BASE_URL` + `STALWART_ADMIN_USER` + `STALWART_ADMIN_PASSWORD`)
- **MX record:** `MX 10 mail.coldbirds.com` added during domain DNS provisioning
- **IMAP password:** generated **once** and reused on retry (see Phase 3 idempotency)
- **No new DB migration:** `imapHost/Port/Username/Password` already exist on `Mailbox`
- **No new `ColdInfraStatus` states:** Stalwart account creation is per-mailbox, not domain infra

---

## Architecture after integration

```
Outbound flow:  App → ACS (smtp.azurecomm.net:587) → Recipient
Inbound flow:   Sender → MX (mail.coldbirds.com) → Stalwart → user mailbox
App reads:      App → IMAP (mail.coldbirds.com:993) → Stalwart

Domain provisioning (ColdInfraProvision state machine — unchanged)
  └─ DNS step also writes: MX 10 mail.coldbirds.com (idempotent upsert)

Per-mailbox provisioning (provisionColdInfraMailbox — extended)
  ├─ createSmtpUsername(acsName, email)       → ACS (outbound auth)
  ├─ createStalwartAccount(email, password)   → Stalwart (inbound/IMAP auth)
  └─ updateMailboxAdminFields({
       smtpHost: "smtp.azurecomm.net", smtpPort: 587,
       smtpUsername: email, smtpPassword: AZURE_SMTP_ENTRA_CLIENT_SECRET,
       imapHost: "mail.coldbirds.com", imapPort: 993,
       imapUsername: email, imapPassword: <random — stable across retries>,
     })
```

---

## Stalwart Admin API

```
PUT /api/principal/{email}                  ← upsert (idempotent)
DELETE /api/principal/{email}               ← idempotent (404 OK)
Authorization: Basic base64(STALWART_ADMIN_USER:STALWART_ADMIN_PASSWORD)
Content-Type: application/json

Body for PUT:
{
  "type": "individual",
  "emails": ["{email}"],
  "secrets": ["{password}"]
}
```

> **Critical:** PUT is upsert — calling it again with a different password **overwrites** the previous one and breaks the IMAP client. See Phase 3 for the stable-password retry strategy.

---

## Phases

### Phase 1 — Constants + Stalwart lib  `src/lib/`

**Constants** (append to `src/lib/constants.ts`):
```typescript
export const STALWART_BASE_URL = process.env.STALWART_BASE_URL ?? "";
export const STALWART_ADMIN_USER = process.env.STALWART_ADMIN_USER ?? "";
export const STALWART_ADMIN_PASSWORD = process.env.STALWART_ADMIN_PASSWORD ?? "";
export const STALWART_HOST = process.env.STALWART_HOST ?? "mail.coldbirds.com";
export const STALWART_IMAP_PORT = 993;
```

**New lib** `src/lib/stalwart.ts`:
```typescript
export type StalwartResult = { ok: true } | { ok: false; error: string };

export async function createStalwartAccount(
  email: string,
  password: string
): Promise<StalwartResult>;

export async function deleteStalwartAccount(
  email: string
): Promise<StalwartResult>;
```

**Implementation notes:**
- `lib/http.ts` exposes only `httpGet/Post/Patch/Delete` — **no PUT helper**. Either:
  - **Option A (preferred):** use `http.put(...)` directly on the exported `AxiosInstance`
  - **Option B:** add `httpPut<T>` to `lib/http.ts` (mirrors the existing helpers)
- Headers: `Authorization: Basic ${Buffer.from(`${STALWART_ADMIN_USER}:${STALWART_ADMIN_PASSWORD}`).toString("base64")}`, `Content-Type: application/json`
  - Or use axios's built-in `auth: { username: STALWART_ADMIN_USER, password: STALWART_ADMIN_PASSWORD }` option (preferred — avoids manual base64)
- Validate env at call time: if `STALWART_BASE_URL`, `STALWART_ADMIN_USER`, or `STALWART_ADMIN_PASSWORD` is missing → return `{ ok: false, error: "Stalwart not configured" }`
- PUT is upsert → success on 200/201/204; treat 409 as ok (idempotent)
- DELETE: success on 200/204; treat 404 as ok (already gone)
- Email must be URL-encoded in the path: `encodeURIComponent(email)`

**Spec** `src/lib/stalwart.spec.ts` — write FIRST. Mock `axios`:
- `createStalwartAccount` → 200 success
- `createStalwartAccount` → 409 idempotent (returns ok)
- `createStalwartAccount` → 500 propagates error message
- `createStalwartAccount` → 401 returns auth error (bad creds)
- `createStalwartAccount` → missing env returns `{ ok: false, error: "Stalwart not configured" }`
- `createStalwartAccount` → sends Basic auth header derived from user+password
- `createStalwartAccount` → URL-encodes the email path segment
- `deleteStalwartAccount` → 204 success
- `deleteStalwartAccount` → 404 idempotent

---

### Phase 2 — MX record in DNS provisioning  `src/services/cloudflare.service.ts`

Extend `addAzureVerificationRecords` with MX upsert — same pattern as the existing SPF logic (find → delete duplicates → update keeper OR create if none).

**Type widening** — `toCreate` must support MX + priority:
```typescript
const toCreate: Array<{
  type: "TXT" | "CNAME" | "MX";
  name: string;
  content: string;
  priority?: number;
}> = [ /* existing entries unchanged */ ];
```

**MX block** (insert after SPF block, before the `toCreate` loop):
```typescript
// MX: exactly one MX at the apex pointing to Stalwart. Delete extras, update if wrong.
const stalwartHostNorm = STALWART_HOST.toLowerCase().replace(/\.$/, "");
const allMxRecords = existingRecords.filter(
  (r) => r.type === "MX" && normalizeName(r.name) === apexNorm
);

if (allMxRecords.length === 0) {
  toCreate.push({ type: "MX", name: domainName, content: STALWART_HOST, priority: 10 });
} else {
  const [keep, ...duplicates] = allMxRecords;
  for (const dup of duplicates) {
    await cf.dns.records.delete(dup.id, { zone_id: zoneId });
  }
  if (keep.content.toLowerCase().replace(/\.$/, "") !== stalwartHostNorm) {
    await cf.dns.records.update(keep.id, {
      zone_id: zoneId, type: "MX", name: domainName,
      content: STALWART_HOST, priority: 10, ttl: 1,
    });
  }
}
```

**Update the create loop** to pass `priority` when present:
```typescript
for (const record of toCreate) {
  if (wouldConflict(record.type, record.name, record.content)) continue;
  try {
    await cf.dns.records.create({
      zone_id: zoneId,
      type: record.type,
      name: record.name,
      content: record.content,
      ttl: 1,
      ...(record.priority !== undefined ? { priority: record.priority } : {}),
    });
  } catch (createErr) { /* unchanged 81053 swallow */ }
}
```

> Note: the generic `wouldConflict` fallback for non-TXT/CNAME types only checks type+name, so an MX with the wrong target would be silently skipped by the loop. That's why the MX branch above handles the "wrong target" case via explicit `update` before the loop runs.

**Spec additions** in `cloudflare.service.spec.ts`:
- MX created when none exists (asserts priority: 10, content: STALWART_HOST)
- MX skipped when correct record already exists (no update/create call)
- MX updated when wrong target exists
- Duplicate MX records: first kept, rest deleted

---

### Phase 3 — Per-mailbox provisioning  `src/services/cold-infra-provision.service.ts`

**Idempotency strategy:** Reuse the existing `mailbox.imapPassword` on retry instead of generating a new one. Since Stalwart's PUT is upsert, regenerating would overwrite credentials the IMAP client may already be using.

```typescript
import { randomBytes } from "crypto";
import { createStalwartAccount } from "@/lib/stalwart";
import { STALWART_HOST, STALWART_IMAP_PORT } from "@/lib/constants";

// In provisionColdInfraMailbox, AFTER createSmtpUsername succeeds:

// Reuse existing password if a prior attempt already set it.
const imapPassword = mailbox.imapPassword ?? randomBytes(16).toString("hex");

const stalwartResult = await createStalwartAccount(mailbox.emailAddress, imapPassword);
if (!stalwartResult.ok) {
  throw new Error(`Failed to create Stalwart account: ${stalwartResult.error}`);
}

await updateMailboxAdminFields(mailboxId, {
  smtpHost: "smtp.azurecomm.net",
  smtpPort: 587,
  smtpUsername: mailbox.emailAddress,
  smtpPassword: AZURE_SMTP_ENTRA_CLIENT_SECRET,
  imapHost: STALWART_HOST,
  imapPort: STALWART_IMAP_PORT,
  imapUsername: mailbox.emailAddress,
  imapPassword,
});
```

**Prerequisite:** the mailbox fetch used inside `provisionColdInfraMailbox` must return `imapPassword`. Verify the select in `findAdminMailboxById` (or whichever repo function feeds this service) and add `imapPassword` if missing.

**Spec additions** in `cold-infra-provision.service.spec.ts`:
- `provisionColdInfraMailbox` → sets both IMAP and SMTP fields on success
- `provisionColdInfraMailbox` → reuses existing `imapPassword` when already set
- `provisionColdInfraMailbox` → generates a new password when `imapPassword` is null
- `provisionColdInfraMailbox` → throws if Stalwart account creation fails
- `provisionColdInfraMailbox` → does NOT call `updateMailboxAdminFields` if Stalwart step fails

---

### Phase 4 — UI tweak  `src/components/admin/cold-infra-provision-panel.tsx`

The success card currently shows only SMTP details. Add IMAP details side-by-side (match existing markup conventions):

```tsx
<div className="grid grid-cols-2 gap-3 text-sm">
  <div>
    <p className="font-medium">SMTP (outbound)</p>
    <p>smtp.azurecomm.net:587</p>
  </div>
  <div>
    <p className="font-medium">IMAP (inbound)</p>
    <p>mail.coldbirds.com:993</p>
  </div>
</div>
```

---

## Files to create / modify

| File | Change |
|---|---|
| `src/lib/constants.ts` | Add 4 Stalwart constants |
| `src/lib/stalwart.ts` | **New** — Stalwart Admin API client |
| `src/lib/stalwart.spec.ts` | **New** — TDD spec (write first) |
| `src/services/cloudflare.service.ts` | MX upsert block + widen `toCreate` type + pass priority in create |
| `src/services/cloudflare.service.spec.ts` | 4 new MX test cases |
| `src/repositories/admin.repository.ts` (or equivalent) | Ensure `imapPassword` is selected in the mailbox fetch used by provisioning |
| `src/services/cold-infra-provision.service.ts` | Extend `provisionColdInfraMailbox` — Stalwart + IMAP + stable-password retry |
| `src/services/cold-infra-provision.service.spec.ts` | 5 new mailbox provisioning test cases |
| `src/components/admin/cold-infra-provision-panel.tsx` | Show IMAP creds alongside SMTP in success card |

No schema migration needed.

---

## Out of scope (deferred)

- **Mailbox deletion → Stalwart cleanup:** `deleteStalwartAccount` is built but not wired. Wire it from the mailbox delete action in a follow-up.
- **Password rotation:** no rotation flow. Manual admin task only.
- **`smtpPassword` storing `AZURE_SMTP_ENTRA_CLIENT_SECRET`:** pre-existing — the Entra app client secret is global, not per-mailbox. Acceptable while ACS SMTP auth uses OAuth-via-Entra. Revisit if the auth model changes.

---

## Validation checklist

- [ ] `npx jest "stalwart|cold-infra|cloudflare.service" --no-coverage` — all pass
- [ ] `npx tsc --noEmit` — zero errors in changed files
- [ ] `.env` has `STALWART_BASE_URL`, `STALWART_ADMIN_USER`, `STALWART_ADMIN_PASSWORD`, `STALWART_HOST`
- [ ] Live: `dig mx yourdomain.com` → `10 mail.coldbirds.com`
- [ ] Live: IMAP login at `mail.coldbirds.com:993` with generated password works
- [ ] Live: Outbound send via `smtp.azurecomm.net:587` works
- [ ] Live: Re-run "Create Mailbox" → no password change (idempotency holds)

---

## Ops prerequisites (one-time, before rollout)

### 1. Stalwart server provisioned
- Stalwart deployed at `mail.coldbirds.com`
- TLS cert valid (Let's Encrypt)
- Admin user provisioned in Stalwart → `STALWART_ADMIN_USER` + `STALWART_ADMIN_PASSWORD`
- Ports open: 25 (MX inbound), 993 (IMAPS), 443 (admin API)

### 2. Stalwart configured to relay outbound via ACS
In Stalwart's `config.toml`:

```toml
[queue.outbound.next-hop."default"]
protocol = "smtp"
host = "smtp.azurecomm.net"
port = 587
tls = { implicit = false, allow-invalid-certs = false }

[queue.outbound.next-hop."default".auth]
username = "<smtp-username>"
secret = "<AZURE_SMTP_ENTRA_CLIENT_SECRET>"
```

All outbound mail from Stalwart relays via ACS automatically — no per-domain code.

### 3. DNS at `coldbirds.com`
- `A` record `mail.coldbirds.com` → Stalwart server IP
- PTR (reverse DNS) for the Stalwart IP → `mail.coldbirds.com`
- SPF / DKIM / DMARC for `coldbirds.com` itself (separate from customer domains)
