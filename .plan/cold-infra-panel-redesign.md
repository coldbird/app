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
