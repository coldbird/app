# Plan: Domain Single-Provider Enforcement + Form Reorder

## Problem

The current "Create New Mailbox" form:
1. Shows provider first (before customer/domain is chosen) — wrong UX order.
2. Allows any provider to be selected for any domain at any time, even when existing mailboxes on that domain already use a different provider.
3. Has no enforcement at the service layer — a mismatched provider can be submitted directly via the action.

## Decisions (locked)

- **Domain provider is determined by its first non-deleted mailbox.** If all mailboxes on a domain are soft-deleted, the domain is "free" again (re-usable with any provider).
- **Form order**: Customer → Virtual Profile → Domain → Provider (auto-locked or free) → Email Address → Password.
- **Auto-lock**: When a domain is selected and it already has mailboxes, the provider is auto-set and rendered read-only (with a lock badge). The provider toggle is hidden.
- **Backend enforcement**: `addMailbox` service validates provider match — a direct action call with the wrong provider returns a field error, not a crash.
- **`findAllDomains` stays untouched.** Other consumers (sequencers page, domain service, app-pages tests) depend on its current shape. The mailbox-form data path uses a new dedicated repo function instead.
- **No schema migration**: no DB changes needed.

---

## Architecture — data flow

```
findDomainsWithFirstMailboxProvider (new repo fn)
  → returns Array<{ id, name, customerId, mailboxProvider: MailboxProvider | null }>

mailboxes/page.tsx + customer-detail-client.tsx
  → build DomainOption[] with mailboxProvider included

CreateMailboxForm (client)
  → on domain change:
      - locked   → setProvider(selectedDomain.mailboxProvider)
      - unlocked → setProvider(DEFAULT_PROVIDER)   // reset if previously locked

addMailbox (service)
  → findFirstMailboxProviderByDomain(domainId)
  → mismatch → { success: false, fieldErrors: { provider: […] } }
```

---

## Phases

### Phase 1 — Data layer

#### 1a. `src/types/ui.types.ts`
Add optional, properly-typed field to `DomainOption`:
```typescript
import type { MailboxProvider } from "@/prisma/enums";

export interface DomainOption {
  readonly id: string;
  readonly name: string;
  readonly customerId: string;
  readonly mailboxProvider?: MailboxProvider | null;  // null = no mailboxes yet (free choice)
}
```

#### 1b. `src/repositories/domain.repository.ts`
**Do NOT modify `findAllDomains`** — it's used by the sequencers page, domain service, and snapshot tests. Add a new dedicated repo function instead:
```typescript
export async function findDomainsWithFirstMailboxProvider(userId: string) {
  const rows = await prisma.domain.findMany({
    where: { ...notDeleted, customer: { userId } },
    select: {
      id: true,
      name: true,
      customerId: true,
      mailboxes: {
        take: 1,
        where: { deletedAt: null },
        select: { provider: true },
        orderBy: { createdAt: "asc" },   // oldest = original provider
      },
    },
    orderBy: { name: "asc" },
  });
  return rows.map((d) => ({
    id: d.id,
    name: d.name,
    customerId: d.customerId,
    mailboxProvider: d.mailboxes[0]?.provider ?? null,
  }));
}
```

**Spec** (`src/repositories/domain.repository.spec.ts`):
- returns `mailboxProvider: null` for domains with no active mailboxes
- returns the oldest mailbox's provider when mailboxes exist
- ignores soft-deleted mailboxes
- scopes by `userId` (cross-user isolation)

#### 1c. `src/repositories/mailbox.repository.ts`
Lightweight lookup used by the service for backend enforcement:
```typescript
export async function findFirstMailboxProviderByDomain(domainId: string) {
  return prisma.mailbox.findFirst({
    where: { domainId, deletedAt: null },
    select: { provider: true },
    orderBy: { createdAt: "asc" },
  });
}
```
> Not scoped by userId — the caller (`addMailbox`) already verifies domain ownership via `findDomainById(domainId, userId)` before calling this.

**Spec** (`src/repositories/mailbox.repository.spec.ts`):
- returns `null` when domain has no active mailboxes
- returns the oldest mailbox's provider when mailboxes exist
- ignores soft-deleted mailboxes

---

### Phase 2 — Service enforcement

#### `src/services/mailbox.service.ts` — `addMailbox`

After existing domain + profile validation, before `findMailboxByEmail`:
```typescript
import { findFirstMailboxProviderByDomain } from "@/repositories/mailbox.repository";

const domainProvider = await findFirstMailboxProviderByDomain(data.domainId);
if (domainProvider && domainProvider.provider !== data.provider) {
  return {
    success: false,
    error: "Validation failed.",
    fieldErrors: {
      provider: [
        `This domain already uses ${domainProvider.provider}. All mailboxes on the same domain must use the same provider.`,
      ],
    },
  };
}
```

**Spec additions** (`src/services/mailbox.service.spec.ts`):
- `addMailbox` → succeeds when domain has no existing mailboxes
- `addMailbox` → succeeds when provider matches existing domain mailboxes
- `addMailbox` → returns provider fieldError when provider mismatches existing domain mailboxes
- `addMailbox` → allows any provider on a domain whose only mailboxes are soft-deleted

---

### Phase 3 — Page + customer-detail data mapping

#### 3a. `src/app/(dashboard)/dashboard/mailboxes/page.tsx`

Replace the `findAllDomains` call used for the form's `domains` prop with `findDomainsWithFirstMailboxProvider`. (`findAllDomains` is still used in other places — leave them alone; only the data feeding the create-mailbox form changes.)

```typescript
import { findAllDomains, findDomainsWithFirstMailboxProvider } from "@/repositories/domain.repository";

// In the Promise.all, replace the findAllDomains call:
findDomainsWithFirstMailboxProvider(userId),
```

The result already has `{ id, name, customerId, mailboxProvider }` shape — pass it directly (with `serializeForClient`) to `MailboxListClient.domains`.

> If the page also needs `findAllDomains` for the filter bar's domain list, keep the existing call and run both in parallel.

#### 3b. `src/components/customers/customer-detail-client.tsx`

The `customer.domains` data already includes the nested `mailboxes` array (used by `flatMailboxes`). Just include `mailboxProvider` when building `domainOptions`:
```typescript
const domainOptions: DomainOption[] = customer.domains.map((d) => ({
  id: d.id,
  name: d.name,
  customerId: customer.id,
  mailboxProvider: d.mailboxes[0]?.provider ?? null,
}));
```
> Verify `customer.domains[].mailboxes` is ordered by `createdAt asc` at the repo layer, or pick the oldest explicitly. If ordering isn't guaranteed, use:
> `d.mailboxes.length > 0 ? d.mailboxes.reduce((a, b) => new Date(a.createdAt) < new Date(b.createdAt) ? a : b).provider : null`
> (Or just trust any one — they should all be the same provider once enforcement ships.)

---

### Phase 4 — Form reorder + provider auto-lock

#### `src/components/mailboxes/create-mailbox-form.tsx`

**State + constants:**
```typescript
const DEFAULT_PROVIDER: MailboxProvider = "GSUITE";

const [provider, setProvider] = useState<MailboxProvider>(DEFAULT_PROVIDER);
// …
const isProviderLocked = !!selectedDomain?.mailboxProvider;
```

**Sync provider with selected domain** — must cover BOTH directions (lock and unlock):
```typescript
useEffect(() => {
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional: sync provider with domain
  if (selectedDomain?.mailboxProvider) {
    setProvider(selectedDomain.mailboxProvider);
  } else if (selectedDomain) {
    // domain selected but has no mailboxes — reset to default so a previously
    // locked value doesn't bleed into a new free-choice domain
    setProvider(DEFAULT_PROVIDER);
  }
}, [selectedDomain?.mailboxProvider, selectedDomain?.id]);
```

**Form field order:**
1. Customer (existing, unchanged)
2. Virtual Profile (moved up — was 2nd already, just kept above Domain)
3. Domain
4. Provider — conditional rendering:
   - `!domainId` → render nothing (provider section hidden until domain chosen)
   - `isProviderLocked` → read-only badge with `IconLock` (import from `@tabler/icons-react`):
     ```tsx
     <div className="flex items-center gap-2 rounded-lg border border-input bg-muted/50 px-3 py-2">
       <IconLock className="size-4 text-muted-foreground" />
       <span className="inline-flex size-5 items-center justify-center rounded border bg-muted text-[10px] font-bold">
         {MAILBOX_PROVIDER_CONFIG[provider]?.icon ?? "?"}
       </span>
       <span className="text-sm font-medium">{MAILBOX_PROVIDER_CONFIG[provider]?.label ?? provider}</span>
       <span className="ml-auto text-xs text-muted-foreground">Locked — domain already has mailboxes</span>
     </div>
     ```
   - `!isProviderLocked` → existing radio toggle
5. Email Address (existing, unchanged)
6. Password (existing, unchanged)

**`canSubmit` update** — explicit:
```typescript
const canSubmit = customerId && domainId && profileId && username && !!provider &&
  (provider === "MICROSOFT365" || provider === "COLD_INFRA" || !!password) &&
  !usernameExists && !checkingUsername;
```

**Existing auto-generate-password effect** (on M365/COLD_INFRA) stays as-is.

---

## Files to create / modify

| File | Change |
|---|---|
| `src/types/ui.types.ts` | Add `mailboxProvider?: MailboxProvider \| null` to `DomainOption` |
| `src/repositories/domain.repository.ts` | **New** `findDomainsWithFirstMailboxProvider` (don't touch `findAllDomains`) |
| `src/repositories/domain.repository.spec.ts` | 4 new tests for new repo fn |
| `src/repositories/mailbox.repository.ts` | New `findFirstMailboxProviderByDomain` |
| `src/repositories/mailbox.repository.spec.ts` | 3 new tests |
| `src/services/mailbox.service.ts` | `addMailbox`: domain-provider mismatch guard |
| `src/services/mailbox.service.spec.ts` | 4 new tests for mismatch enforcement |
| `src/app/(dashboard)/dashboard/mailboxes/page.tsx` | Use new repo fn for the create-form domain list |
| `src/components/customers/customer-detail-client.tsx` | Map `mailboxProvider` from `d.mailboxes[0]?.provider` |
| `src/components/mailboxes/create-mailbox-form.tsx` | Reorder form + provider auto-lock UI + import `IconLock` |
| `src/components/mailboxes/mailboxes.spec.tsx` | Update existing `CreateMailboxForm` tests for new field order + locked-provider rendering |

No schema migration needed.

---

## Edge cases

| Scenario | Behaviour |
|---|---|
| Domain has 0 non-deleted mailboxes | `mailboxProvider = null` → free provider picker, defaults to GSUITE |
| Domain has ≥1 mailbox | `mailboxProvider = <that provider>` → locked badge, picker hidden |
| User switches from locked domain back to a free domain | Effect resets provider to `DEFAULT_PROVIDER` |
| User submits via action with mismatched provider | Service returns `fieldErrors.provider` |
| `defaultCustomerId` prop locks the customer | Already handled — no change needed |
| Admin mailbox creation (`isAdmin=true`) | Same rules apply — service-level guard catches mismatches regardless of `isAdmin` |
| Race: two creates with different providers submitted simultaneously on an empty domain | Both pass the read-time guard; the second create succeeds with a mismatched provider. **Accepted risk** — highly unlikely in practice; can be hardened later with a transaction + re-check inside `createMailbox` if needed. |

---

## Validation checklist

- [ ] `npx jest "mailbox.service|mailbox.repository|create-mailbox-form" --no-coverage` — all pass
- [ ] `npx tsc --noEmit` — zero errors
- [ ] Manual: create first mailbox on a domain with GSUITE → next create form auto-locks to GSUITE
- [ ] Manual: direct action call with mismatched provider → returns fieldErrors (not 500)
- [ ] Manual: domain with all soft-deleted mailboxes → provider picker is free
