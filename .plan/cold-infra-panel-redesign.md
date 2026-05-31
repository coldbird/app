# Plan: coldInfra Panel — Remove Manual Controls, Add Read-Only Log Viewer

**Status:** ✅ Complete

---

## Problem

The `ColdInfraProvisionPanel` component was built when provisioning was manual. It exposed:
- "Provision Infrastructure" button (start Azure state machine)
- "Provision Mailbox" button (trigger per-mailbox Azure + Stalwart)
- "Re-sync to Stalwart" button
- "Rotate IMAP password" button
- "Test relay" button
- "Create FROM address" button

The SQS queue (`cold-infra-auto-provision`) **already handles all of this automatically** end-to-end:
1. Dispatch cron (every 15 min) finds eligible domains → auto-creates `ColdInfraProvision` records → enqueues
2. Consumer Lambda drives state machine → calls `autoConfirmProvisionedMailbox` → `adminConfirmed=true` + `status=ACTIVE`

There is nothing left for admin to manually trigger. The panel should become a **read-only live log viewer** so admin can monitor progress and share diagnostic information with developers.

---

## Decisions (locked)

| # | Decision |
|---|----------|
| 1 | All manual action buttons removed from `ColdInfraProvisionPanel` |
| 2 | "Provision Infrastructure" button removed — cron auto-creates provision records |
| 3 | Stalwart tools ("Re-sync", "Rotate IMAP password", "Test relay") removed |
| 4 | "Confirm & Start Warmup" button **stays** in `admin-mailbox-detail.tsx` (manual override) |
| 5 | Queue already calls `autoConfirmProvisionedMailbox` → sets `adminConfirmed=true` + `ACTIVE` |
| 6 | Panel polls `/api/admin/cold-infra/[domainId]/status` (GET, read-only) every 4 s while non-terminal |
| 7 | `acsSmtpPassword` prop removed — ACS relay test section gone |
| 8 | Step log is primary observability surface — always visible, humanized + collapsible technical |

---

## New Panel States

| Condition | What admin sees |
|-----------|-----------------|
| `provision === null` | "Awaiting queue" info card — no action available |
| `status` is active (`PENDING`…`ASSIGNING_ROLE`) | Spinning progress + step timeline + live log |
| `status === "FAILED"` | Humanized error banner + auto-retry notice + step timeline + log |
| `status === "VERIFYING_DOMAIN"` | DNS propagation notice + step timeline + log |
| `status === "COMPLETED"`, mailbox not yet `CREATED` | "Queue provisioning mailboxes…" + step timeline |
| `status === "COMPLETED"` + `senderUsernameCreated` | Green "Active" header + SMTP/IMAP credentials (read-only) + collapsible log |

---

## Step Log Design

Each `StepLogEntry` in `provision.stepLog` renders as a timeline row:

```
[icon]  [Human step label]           [relative time, e.g. "2 min ago"]
         Humanized description
         [▶ Technical details]  ← collapsible, shows raw error string
```

Icons:
- `status: "ok"` → green check
- `status: "error"` → red X
- `status: "pending"` → amber clock/spinner

Humanized step labels:
| `step` | Human label |
|--------|-------------|
| `PENDING` | Checking prerequisites |
| `CREATING_RESOURCE_GROUP` | Creating Azure Resource Group |
| `CREATING_EMAIL_SERVICE` | Creating Email Communication Service |
| `ADDING_DOMAIN` | Adding custom domain |
| `VERIFYING_DOMAIN` | Verifying domain DNS records |
| `CREATING_ACS` | Creating Azure Communication Service |
| `LINKING_DOMAIN` | Linking email domain to ACS |
| `ASSIGNING_ROLE` | Assigning SMTP Entra role |
| `COMPLETED` | Provisioning complete |

Humanized error patterns (`humanizeError`):
| Pattern in error string | Human message |
|-------------------------|---------------|
| `AuthorizationFailed` / `does not have authorization` | "Azure RBAC permissions not yet propagated — will retry automatically" |
| `The username is not available` | "SMTP username conflict in Azure — trying an alternate name" |
| `alreadyExists` / `primaryKeyViolation` | "Resource already exists — continuing idempotently" |
| `isStillProvisioning` / `DeploymentActive` | "Azure is still creating the previous resource — waiting" |
| DNS / `DomainVerification` | "Waiting for DNS records to propagate across the internet" |
| Anything else | "Unexpected error — see technical details below" |

---

## Files Changed

| File | Change |
|------|--------|
| `src/components/admin/cold-infra-provision-panel.tsx` | Full rewrite — read-only log viewer |
| `src/components/admin/admin-mailbox-detail.tsx` | Remove `acsSmtpPassword` prop from `ColdInfraProvisionPanel` call |
| `src/app/admin/mailboxes/[id]/page.tsx` | Remove `acsSmtpPassword` from panel props (if present) |

## Files NOT Changed

| File | Why |
|------|-----|
| `src/services/cold-infra-provision.service.ts` | Queue already auto-confirms |
| `src/cron/cold-infra-auto-provision.ts` | Already correct |
| `src/app/api/cron/cold-infra-provision/*` | Already correct |
| `src/components/admin/admin-mailbox-detail.tsx` (Confirm button) | Stays as-is — manual override |
| `src/actions/admin.actions.ts` | Actions stay (may be used elsewhere) |

---

## Implementation Order

1. ✅ Rewrite `cold-infra-provision-panel.tsx` (read-only, humanized log viewer)
2. ✅ Update `admin-mailbox-detail.tsx` — `acsSmtpPassword` prop never existed; panel call is clean (`mailbox` + `initialProvision` only)
3. ✅ Admin mailbox page — no `acsSmtpPassword` prop was ever passed
4. ✅ Update `cold-infra-provision-panel.spec.tsx` — covers `humanizeError` (7 cases) + all panel render states
5. ✅ `npx tsc --noEmit` — zero errors
6. ✅ Full test suite — 5612/5612 passing
7. ✅ Removed password display from IMAP card in "Active" state — `RevealableField` component deleted
8. ✅ DB backfill: 60 COLD_INFRA mailboxes promoted `CREATED` → `ACTIVE` (`adminConfirmed=true` cohort)
9. ✅ Auto-confirm + activate COLD_INFRA mailbox on successful Connection Test — `verifyCredentials` calls `confirmMailboxAdmin` when both IMAP+SMTP pass and mailbox is not yet confirmed; card shows toast + refreshes page

---

## Actual Final File State

| File | Status | Notes |
|------|--------|-------|
| `src/components/admin/cold-infra-provision-panel.tsx` | ✅ Done | Full read-only rewrite: polling, step progress, log timeline, humanized errors. Password field removed from IMAP card. `RevealableField`, `IconEye`, `IconEyeOff`, `IconCopy`, `toast` import all removed. |
| `src/components/admin/admin-mailbox-detail.tsx` | ✅ Done | Panel call uses `mailbox` + `initialProvision` — no extra props needed |
| `src/app/admin/mailboxes/[id]/page.tsx` | ✅ No change needed | Never passed `acsSmtpPassword` |
| `src/components/admin/cold-infra-provision-panel.spec.tsx` | ✅ Done | `humanizeError` suite + all 6 panel render state tests |
| `scripts/backfill-created-to-active.ts` | ✅ Done | One-off script; promoted 60 COLD_INFRA mailboxes from `CREATED` → `ACTIVE` where `adminConfirmed=true` |
| `src/services/mail-verify.service.ts` | ✅ Done | Added `autoActivated?: boolean` to `ConnectionTestResult` |
| `src/services/admin.service.ts` | ✅ Done | `verifyCredentials`: auto-calls `confirmMailboxAdmin` for unconfirmed COLD_INFRA when both checks pass; returns `autoActivated: true` |
| `src/actions/admin.actions.ts` | ✅ Done | `verifyCredentialsAction` return type widened to `ActionResult<ConnectionTestResult>` |
| `src/components/admin/admin-connection-test-card.tsx` | ✅ Done | On `autoActivated: true`: toast + `router.refresh()` |
| `src/components/admin/admin-connection-test-card.spec.tsx` | ✅ Done | New spec: 3 cases — auto-activation toast+refresh, no-op when absent, `onTestComplete` callback |
| `src/services/admin.service.spec.ts` | ✅ Done | 3 new cases: auto-confirm fires, skipped when already confirmed, skipped when connection fails |

---

---

## How Auto-Provisioning Works (Plain English)

When a customer signs up and is assigned COLD_INFRA mailboxes, **no human needs to click anything**. A background timer checks every 15 minutes, finds ready domains, and drives everything to completion automatically.

### The 3 Players

```mermaid
flowchart LR
    CRON["⏱ Cron\n(every 15 min)"]
    SQS["📬 SQS Queue\ncold-infra-auto-provision"]
    LAMBDA["⚡ Lambda\nconsumer"]
    NEXTJS["🖥 Next.js\nAPI Routes"]

    CRON -- "1. finds ready domains\nenqueues each one" --> SQS
    SQS -- "2. delivers 1 message\nper invocation" --> LAMBDA
    LAMBDA -- "3. calls /advance in a loop\nuntil done or 9-min budget" --> NEXTJS
    LAMBDA -- "4. calls /provision-mailbox\nfor each PENDING mailbox" --> NEXTJS
```

### What makes a domain "ready"?

All four must be true:
1. Domain is not deleted
2. Nameservers are `ACTIVE` (customer's DNS is pointed at us)
3. Cloudflare zone exists
4. Has at least one `COLD_INFRA` mailbox with `status = PENDING`

The dispatch cron auto-creates the `ColdInfraProvision` record on first encounter — no admin "Start" click needed.

### The Azure State Machine

```mermaid
flowchart TD
    PENDING -->|"New customer:\ncreate Azure Resource Group"| RG[CREATING_RESOURCE_GROUP]
    PENDING -->|"Existing customer:\nskip RG"| ECS

    RG --> |"Create Email\nCommunication Service"| ECS[CREATING_EMAIL_SERVICE]
    ECS --> |"Add domain +\nadd DNS records to Cloudflare"| ADD[ADDING_DOMAIN]
    ADD --> |"Ask Azure to verify DNS"| VER[VERIFYING_DOMAIN]

    VER --> |"DNS not yet propagated\n⏳ wait 30s, try again"| VER
    VER --> |"DNS verified ✅"| ACS[CREATING_ACS]

    ACS --> |"Link email domain to ACS"| LINK[LINKING_DOMAIN]
    LINK --> |"Assign SMTP Entra role"| ROLE[ASSIGNING_ROLE]
    ROLE --> DONE[✅ COMPLETED]

    PENDING & RG & ECS & ADD & VER & ACS & LINK & ROLE -->|"Hard error"| FAIL[❌ FAILED]
    FAIL -->|"Next 15-min cron run\nresumes from failed step"| PENDING

    DONE --> MAILBOX([Provision each mailbox])
```

### What happens after Azure completes — the Mailbox Step

```mermaid
flowchart TD
    DONE[Azure COMPLETED] --> MB["For each PENDING\nCOLD_INFRA mailbox"]

    MB --> RENAME["Sanitise email for Azure ARM\n(strip dots/underscores)"]
    RENAME --> SMTP_USER["Create SMTP username on Azure ACS\n(on 409 conflict: try up to 31 prefix variants)"]
    SMTP_USER --> FROM["Create MailFrom address\non Azure ECS"]
    FROM --> STALWART["Create account on Stalwart\n(our IMAP/SMTP server)\nusing mailbox.password"]
    STALWART --> DNS["Sync DKIM + MX records\nto Cloudflare (best-effort)"]
    DNS --> CREDS["Write SMTP/IMAP host, port,\nusername, password to DB"]
    CREDS --> CREATED["mailbox.status = CREATED"]
    CREATED --> CONFIRM["confirmMailboxAdmin()\nadminConfirmed = true\nstatus = ACTIVE ✅"]
```

### Full end-to-end sequence

```mermaid
sequenceDiagram
    participant DB as Database
    participant Cron as ⏱ Dispatch Cron (15 min)
    participant SQS as 📬 SQS Queue
    participant Lambda as ⚡ Lambda
    participant Next as 🖥 Next.js /advance
    participant Azure as ☁️ Azure
    participant CF as 🌐 Cloudflare
    participant Stalwart as 📧 Stalwart

    Note over DB: Domain active, mailbox PENDING
    Cron->>DB: find eligible domains
    Cron->>DB: create ColdInfraProvision record (if missing)
    Cron->>SQS: enqueue { domainId }

    SQS->>Lambda: deliver message
    loop Every ~5–30s until 9-min budget
        Lambda->>Next: POST /advance
        Next->>Azure: create RG / ECS / domain / ACS / role
        Next->>CF: add verification DNS records
        Next->>DB: update provision status + step log
    end

    Note over DB: ColdInfraProvision = COMPLETED
    Lambda->>Next: POST /provision-mailbox (per mailbox)
    Next->>Azure: create SMTP username + MailFrom address
    Next->>Stalwart: create IMAP/SMTP account
    Next->>CF: sync DKIM + MX records
    Next->>DB: write credentials, status = CREATED
    Next->>DB: confirmMailboxAdmin → status = ACTIVE ✅

    Note over DB: Mailbox is live, adminConfirmed = true
```

### Retry safety net

| What goes wrong | What happens |
|---|---|
| Azure says "still provisioning" | Step is a no-op, Lambda polls again |
| RBAC not propagated yet | Stays in `PENDING` with a soft warning, no failure counted |
| Step genuinely fails | `status = FAILED`, cron re-enqueues in 15 min, **resumes from the failed step** (done steps not replayed) |
| Mailbox provision fails | Mailbox stays `PENDING`, domain re-enqueued next cron run |
| Lambda times out (9 min) | SQS redelivers the message, Lambda picks up where it left off |
| Any Azure/Cloudflare step run twice | Safe — all steps are idempotent by design |

### API routes involved

| Route | Caller | Purpose |
|---|---|---|
| `POST /api/cron/cold-infra-provision/dispatch` | 15-min cron | Find ready domains → create provision records → enqueue to SQS |
| `POST /api/cron/cold-infra-provision/advance` | Lambda (loop) | Advance the state machine one step for a domain |
| `POST /api/cron/cold-infra-provision/provision-mailbox` | Lambda (per mailbox) | Create Stalwart account + Azure SMTP username → set mailbox ACTIVE |

---

## Current DB State: Unprovisioned / Blocked Mailboxes (31 May 2026)

### Summary

| Category | Domains | Mailboxes |
|---|---|---|
| Stuck at `LINKING_DOMAIN` (Azure RBAC error) | 7 | 69 |
| `DISCONNECTED` (credentials present, connection failed) | 2 | 2 |
| **Total blocked** | — | **71** |

---

### Issue 1 — Azure RBAC assignment failing (69 mailboxes across 7 domains)

**Status:** `ColdInfraProvision.status = FAILED`, `failedStep = LINKING_DOMAIN`

**Affected domains:**

| Domain | Mailboxes blocked | Last attempt |
|---|---|---|
| `getbirds.online` | 10 | 2026-05-31 |
| `getcoldbirds.online` | 10 | 2026-05-31 |
| `getcoldbirds.xyz` | 10 | 2026-05-31 |
| `jiblify.com` | 9 | 2026-05-31 |
| `mailmissile.com` | 10 | 2026-05-31 |
| `sendcatalyst.com` | 10 | 2026-05-31 |
| `thecoldbird.online` | 10 | 2026-05-31 |

**What "LINKING_DOMAIN" failure means in code:**

The provision reaches the `stepLinkingDomain` function (dispatched when `status = "LINKING_DOMAIN"`), which calls `assignSmtpEntraRole(provision.acsId)`. This calls Azure RBAC `roleAssignments.create(acsResourceId, uuid, { principalId, roleDefinitionId })` and gets back: **"The request was incorrectly formatted."** (HTTP 400 `InvalidRequestContent`).

**All 7 domains share the same ACS instance:**
```
resourceGroup: coldbirds-rg-76662a08
acsName:       coldbirds-acs-76662a08
acsId:         /subscriptions/9e6e8e65-2fa8-4993-908f-7e77ae901336/resourceGroups/
               coldbirds-rg-76662a08/providers/Microsoft.Communication/
               communicationServices/coldbirds-acs-76662a08
```

**Important clue:** `coldbird.online` (a separate, working domain) uses the **exact same** `acsId` and has `status = COMPLETED` but `failedStep = LINKING_DOMAIN` left over from a past failure. This means the RBAC role assignment was eventually made for this ACS instance through some other path, but the code is still failing for all new domains trying to make the same assignment.

**Root cause candidates:**

| # | Hypothesis | Verdict |
|---|---|---|
| A | `AZURE_SMTP_ENTRA_OBJECT_ID` env var is `""` → `principalId: ""` → Azure 400 | ❌ **Wrong** — env var is set (verified via `scripts/diagnose-cold-infra-stuck.ts`) |
| B | `AZURE_SMTP_ROLE_DEFINITION_ID` env var is `""` → malformed `roleDefinitionId` | ❌ Wrong — `constants.ts` has fallback to built-in Contributor GUID |
| C | The role assignment already exists on this ACS scope, and Azure returns 400 instead of 409 | ✅ **Confirmed root cause** |
| D | Azure RBAC scope at the ACS resource level is no longer valid after an API change | ❌ Wrong — 7 OTHER domains COMPLETED on the same `acsId` |

**Root cause confirmed via DB diagnostic (2026-05-31, `scripts/diagnose-cold-infra-stuck.ts`):**

- `AZURE_SMTP_ENTRA_OBJECT_ID = ab9a13e4…b1f1` (length 36) — **is set**, set 4 days ago.
- Pipeline IS actively running: `updatedAt = 21m ago`, fresh failure logged every ~15 min cron cycle.
- All 7 FAILED domains share the **exact same** `acsId` as 7 OTHER **COMPLETED** domains:
  ```
  /subscriptions/9e6e8e65.../resourceGroups/coldbirds-rg-76662a08/
  providers/Microsoft.Communication/communicationServices/coldbirds-acs-76662a08
  ```
  COMPLETED on this acsId: `coldbirds.online`, `coldbirds.shop`, `coldbird.xyz`, `coolbirds.online`, `coldbird.online`, `coldbirdss.online`, `cold-birds.online`.
- Since the role assignment uses a **deterministic UUID** = `sha256(acsResourceId : AZURE_SMTP_ENTRA_OBJECT_ID)`, all 14 domains (7 failed + 7 completed) compute the **same UUID** at the **same scope**. Once any one of the COMPLETED domains succeeded, the role assignment exists. Every subsequent attempt is now hitting Azure's "duplicate at same scope+UUID" path.
- Azure SDK observed behaviour: returns HTTP 400 `"The request was incorrectly formatted."` instead of the documented 409 `RoleAssignmentExists` for this duplicate case.
- The existing idempotency bypass only matched `"RoleAssignmentExists"` / `"already exists"`, so the 400 fell through to `ok: false`.
- `stepLog` field shows the actual failing step is `ASSIGNING_ROLE` (the `failedStep` DB field reports `LINKING_DOMAIN` because the service buckets both into one phase).

**AWS logs:** searched `/aws/lambda/coldbirds-app-soni-coldbirdsappServerApsouth1Function-bbvbrhre` (the live soni server, log group has 50 streams, most recent stream timestamp = `2026-05-31 06:24:50 UTC`) for `"assignSmtpEntraRole"` and `"incorrectly formatted"` over 7 days — **0 events**. The errors logged in `stepLog` come from the service layer; they are written to DB but the raw Azure SDK exceptions are not echoed to `console.error` at a level captured by CloudWatch.

**Fixes applied (2026-05-31):**

1. **`src/lib/azure-communication.ts`** — `assignSmtpEntraRole`:
   - Defensive guard: returns clear error if `AZURE_SMTP_ENTRA_OBJECT_ID` is empty (was not the actual cause but useful hygiene)
   - **Check-before-create**: call `roleAssignments.get(scope, uuid)` first; if it returns 200, treat as success and skip `create`. This avoids the 400 entirely on retries.
   - **Recovery bypass**: if `create` throws `"The request was incorrectly formatted"`, immediately re-verify with `roleAssignments.get`; treat as success only if the assignment is actually present (defence-in-depth — don't blindly swallow all 400s).
2. **`src/lib/azure-communication.spec.ts`** — +3 new tests:
   - `skips create when assignment already exists (check-before-create)`
   - `treats HTTP 400 ... as success when a subsequent GET confirms the assignment exists`
   - `surfaces the 400 error when the recovery GET also fails (genuine bad request)`
3. **`sst.config.ts`** — Production pre-flight: throws at deploy time if any of `AUTH_SECRET`, `DATABASE_URL`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, `AZURE_SUBSCRIPTION_ID`, `AZURE_TENANT_ID`, `AZURE_SMTP_ENTRA_OBJECT_ID`, `CRON_SECRET` are missing. Was NOT the root cause here, but prevents a future class of silent-empty-string deployments.
4. **`scripts/diagnose-cold-infra-stuck.ts`** (NEW) — read-only Prisma script that prints per-status counts, failure histogram, per-domain detail with stepLog tail, ACS-instance sharing across rows, and a live env-var snapshot. Run with `npx tsx scripts/diagnose-cold-infra-stuck.ts`.

**What unblocks the 69 mailboxes after the fix is deployed:**

1. Deploy `src/lib/azure-communication.ts`.
2. On the next 15-min cron run, `assignSmtpEntraRole` will hit the check-before-create path → returns ok → step `ASSIGNING_ROLE` advances → state machine progresses to `COMPLETED`.
3. Each domain's pending `COLD_INFRA` mailboxes then provision via `provision-mailbox` route → `mailbox.status = ACTIVE`.

---

### Issue 2 — DISCONNECTED mailboxes (2 mailboxes)

| Email | `adminConfirmed` | Credentials | Notes |
|---|---|---|---|
| `nikunj-soni@coolbirds.online` | ✅ yes | ✅ all present | Connection check failed; domain provision = COMPLETED |
| `dharmendra-soni@jiblify.com` | ❌ no | ❌ all missing | Domain provision = FAILED (same RBAC issue as Issue 1) |

- `nikunj-soni@coolbirds.online` needs manual connection re-test / investigation (IMAP or SMTP down?)
- `dharmendra-soni@jiblify.com` will resolve automatically once Issue 1 is fixed for `jiblify.com`

---

## Potential Future Improvements

| # | Idea | Priority |
|---|------|----------|
| 1 | Show live relative time ticking (interval refresh for `relativeTime` display) | Low |
| 2 | Add "force re-provision" escape hatch for stuck `FAILED` records (admin only, separate panel) | Medium |
| 3 | Poll even when `status === "COMPLETED"` but `senderUsernameCreated === false` until mailbox is created | Medium |
| 4 | Show Stalwart mailbox health status (IMAP connection check result) inline in the "Active" card | Low |
| 5 | Drop `imapPassword` DB column (currently deferred — column exists but no code reads/writes it; 301 non-null rows need to be nulled/migrated first) | High (next migration) |
| 6 | The "Active" IMAP card shows host + username but no password — consider whether a "Copy password" action (separate from display) belongs in `AdminCredentialsCard` below the panel instead | Low |
| 7 | Auto-confirm currently skips mailboxes missing any SMTP/IMAP credential field — add a diagnostic warning in the Connection Test card when credentials are missing so admin knows why auto-activation didn't fire | Medium |
| 8 | Once auto-confirmation fires, the `AdminQuickActivate` card (shown when `!adminConfirmed`) disappears on refresh but the `ColdInfraProvisionPanel` "Awaiting queue" state may show briefly — verify the sequenced UX is smooth | Low |
