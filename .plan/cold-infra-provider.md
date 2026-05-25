# Plan: coldInfra Provider (`COLD_INFRA`)

> A new mailbox provider type representing mailboxes provisioned and managed by coldBirds itself.
> Users select this when creating a mailbox that we host/control.

---

## Product Decisions (Locked)

| Decision | Value |
|---|---|
| Enum value | `COLD_INFRA` |
| Display label | `coldInfra` |
| Icon character | `C` (or use a Tabler icon `IconBuildingFactory`) |
| Auth method | Plain-auth (SMTP password, same as SMTP provider) |
| SMTP host | `smtp.coldbirds.com` (same as SMTP — same infra, different identity) |
| IMAP host | `imap.coldbirds.com` |
| Password handling | Auto-generate on provider selection (like MICROSOFT365) |
| SMTP/IMAP fields | Pre-filled from `PROVIDER_MAIL_CONFIG`, not user-editable |
| Billing naming | `coldInfra` → fields: `coldinfraListedPrice`, `coldinfraBilledPrice` |
| Invoice label | `coldInfra Mailboxes` |

---

## Phases

### Phase 1 — Schema + Migration

**File:** `prisma/schema.prisma`

1. Add `COLD_INFRA` to `MailboxProvider` enum (line ~41).
2. Add pricing fields to `BillingProfile` model:
   ```prisma
   coldinfraListedPrice Decimal @db.Decimal(10, 2)
   coldinfraBilledPrice Decimal @db.Decimal(10, 2)
   ```
3. Add same two fields to `MonthlyBill` model (rate snapshot section).

**Migration:** `prisma migrate dev --name add_cold_infra_provider`

> NOTE: The migration adds two new NOT NULL Decimal columns to BillingProfile and MonthlyBill.
> Provide a `@default(0)` or make them nullable for the migration to succeed on existing rows.
> Recommended: `@default(0)` (same as existing behavior when no price is set).

---

### Phase 2 — Types

**File:** `src/types/billing.types.ts`

1. Add `coldinfra: number` to `MailboxCounts` interface (line ~10).
2. Add `coldinfraListedPrice: number` and `coldinfraBilledPrice: number` to `SerializedBillingProfile` (line ~42).
3. Update comment on line ~119 from `'GSUITE' | 'MICROSOFT365' | 'SMTP'` → add `'COLD_INFRA'`.

---

### Phase 3 — Validators

**File:** `src/lib/validators/mailbox.ts`

1. Line 9: `z.enum(["GSUITE", "MICROSOFT365", "SMTP"])` → add `"COLD_INFRA"` (appears in `createMailboxSchema`).
2. Line 27: Same change in `updateMailboxProviderSchema`.

**File:** `src/lib/validators/billing.ts`

1. Add after `smtpBilledPrice`:
   ```ts
   coldinfraListedPrice: optionalPrice,
   coldinfraBilledPrice: optionalPrice,
   ```

---

### Phase 4 — Constants / Config

**File:** `src/lib/ui-constants.ts`

1. Add to `MAILBOX_PROVIDER_CONFIG`:
   ```ts
   COLD_INFRA: { icon: "C", label: "coldInfra" },
   ```
2. Add `"COLD_INFRA"` to `MAILBOX_PROVIDER_OPTIONS` array.

**File:** `src/lib/mail-server-config.ts`

1. Add to `PROVIDER_MAIL_CONFIG`:
   ```ts
   COLD_INFRA: {
     smtpHost: "smtp.coldbirds.com",
     smtpPort: 587,
     imapHost: "imap.coldbirds.com",
     imapPort: 993,
   },
   ```
   (The `satisfies Record<MailboxProvider, MailServerConfig>` constraint will enforce this automatically.)

---

### Phase 5 — UI Component: Create Mailbox Form

**File:** `src/components/mailboxes/create-mailbox-form.tsx`

1. Update the `useEffect` that auto-generates password (currently only on `MICROSOFT365`) to also fire on `COLD_INFRA`:
   ```ts
   if (provider === "MICROSOFT365" || provider === "COLD_INFRA") {
     setPassword(generateSecurePassword());
   }
   ```
2. Review `canSubmit` condition — COLD_INFRA needs same treatment as MICROSOFT365 (no manual password required from user).
3. No dropdown change needed — `MAILBOX_PROVIDER_OPTIONS` drives the select automatically.

---

### Phase 6 — Billing Service

**File:** `src/services/billing.service.ts`

1. `extractMailboxCounts()`:
   - Add `let coldinfra = 0;` counter.
   - Add branch: `else if (mailbox.provider === "COLD_INFRA") coldinfra++;`
   - Add `coldinfra` to return object and to `total`.

2. `serializeProfile()`:
   - Add `coldinfraListedPrice` and `coldinfraBilledPrice` fields to the parameter type and return object.

3. `buildPaymentDetailsEmailData()` (if a `providers` array lists per-provider breakdown):
   - Add `COLD_INFRA` entry with label and counts.

---

### Phase 7 — Invoice Service

**File:** `src/services/invoice.service.ts`

1. Add to `PROVIDER_LABELS`:
   ```ts
   COLD_INFRA: "coldInfra Mailboxes",
   ```
2. Add to `PROVIDER_RATE_FIELD`:
   ```ts
   COLD_INFRA: "coldinfraBilledPrice",
   ```
3. Add `"COLD_INFRA"` to `ALL_PROVIDERS` array.

---

### Phase 8 — Repository: Billing

**File:** `src/repositories/billing.repository.ts`

1. Add `coldinfraListedPrice` and `coldinfraBilledPrice` to any `upsertBillingProfile` / `create` / `select` operations that explicitly list these fields.

---

### Phase 9 — Admin UI: Billing Profile Form

**File:** (wherever the billing profile edit form is — likely `src/components/billing/billing-profile-form.tsx` or similar)

1. Add two new price input rows: `coldInfra Listed Price` and `coldInfra Billed Price`.
2. Follow the existing pattern for `gsuiteListedPrice` / `gsuiteBilledPrice`.

---

### Phase 10 — Tests

Follow TDD: write `.spec.ts` tests first for each changed layer, then implement.

| File | What to test |
|---|---|
| `src/lib/ui-constants.spec.ts` | `MAILBOX_PROVIDER_OPTIONS` includes `"COLD_INFRA"`; config entry exists |
| `src/lib/validators/mailbox.spec.ts` | `"COLD_INFRA"` is accepted by `createMailboxSchema` and `updateMailboxProviderSchema` |
| `src/services/billing.service.spec.ts` | `extractMailboxCounts()` counts `COLD_INFRA` mailboxes correctly; `serializeProfile()` includes coldinfra price fields |
| `src/services/invoice.service.spec.ts` | Invoice line items include `COLD_INFRA` when count > 0; rate field resolves correctly |

---

## Implementation Order

```
Phase 1  →  Phase 2  →  Phase 3  →  Phase 4
     ↓
Phase 5 (UI) & Phase 6 (billing svc) & Phase 7 (invoice svc) — can be parallel
     ↓
Phase 8 (repo) → Phase 9 (admin form) → Phase 10 (tests)
```

---

## Files Touched Summary

| File | Type of change |
|---|---|
| `prisma/schema.prisma` | Add enum value + 4 Decimal fields (2× BillingProfile, 2× MonthlyBill) |
| `src/types/billing.types.ts` | Add `coldinfra` count + 2 price fields to interfaces |
| `src/lib/validators/mailbox.ts` | Add `"COLD_INFRA"` to 2× z.enum() |
| `src/lib/validators/billing.ts` | Add 2 price fields |
| `src/lib/ui-constants.ts` | Add config entry + option |
| `src/lib/mail-server-config.ts` | Add SMTP/IMAP entry |
| `src/components/mailboxes/create-mailbox-form.tsx` | Extend password auto-gen to include COLD_INFRA |
| `src/services/billing.service.ts` | Count + serialize coldinfra |
| `src/services/invoice.service.ts` | Labels, rate field, ALL_PROVIDERS |
| `src/repositories/billing.repository.ts` | Add new price fields to select/upsert |
| Billing profile form component | Add 2 price input fields |
| `src/prisma/enums.ts` | Auto-regenerated by `prisma generate` |
| Test files (×4) | TDD spec files per layer |

---

## Confirmed Decisions

1. **SMTP/IMAP hosts**: `mail.coldbirds.com` for both SMTP and IMAP.
2. **Billing field naming**: `coldinfra` (all lowercase, confirmed).
3. **Default prices**: `@default(1.50)` — $1.50 USD per mailbox per month for both listed and billed price on existing rows.
