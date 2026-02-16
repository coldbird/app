# Email Suspension Flow — Mailbox Health Monitoring

## Overview

Automated mailbox health monitoring system that detects degraded mailboxes via inbox placement rate from Instantly warmup data, flags/suspends them, and provides dashboard visibility for both admin and customer.

## Key Decisions

| Decision | Choice |
|---|---|
| Data source | Instantly warmup analytics only |
| Automation level | Semi-auto: detect + flag, admin or user clicks to suspend. User can enable auto-suspend via settings. |
| Inbox rate threshold | ≥ 90% = healthy, < 90% = degraded (user-configurable 50-100%) |
| Domain degradation rule | > 75% of active mailboxes degraded → domain flagged (user-configurable 10-100%) |
| Check frequency | Cron every 6 hours via API route + external cron |
| Visibility | Both admin + customer dashboards |
| Replacement flow | Not included (future scope) |
| Cron method | API route with `CRON_SECRET` bearer token |

---

## Architecture Diagrams

### System Architecture

```mermaid
graph TB
    subgraph External
        CRON[External Cron<br/>Every 6 hours]
        INSTANTLY[Instantly API v2<br/>Warmup Analytics]
    end

    subgraph API Layer
        CRON_ROUTE["/api/cron/health-check<br/>GET + CRON_SECRET"]
        WEBHOOK["/api/webhooks/instantly<br/>account_error"]
    end

    subgraph Service Layer
        HEALTH_SVC["health.service.ts<br/>runHealthCheck()<br/>suspendMailbox()<br/>recoverMailbox()"]
        SEQ_SVC["sequencer.service.ts"]
        INSTANTLY_PROV["instantly.provider.ts<br/>getWarmupAnalytics()"]
    end

    subgraph Repository Layer
        HEALTH_REPO["health.repository.ts<br/>snapshots / degraded queries"]
        MAILBOX_REPO["mailbox.repository.ts"]
        DOMAIN_REPO["domain.repository.ts"]
    end

    subgraph Database
        DB[(PostgreSQL)]
    end

    subgraph UI Layer
        CUST_DASH["Customer Health Dashboard<br/>/dashboard/mailbox-health"]
        ADMIN_DASH["Admin Health Monitor<br/>/admin/health"]
        ALERT["Dashboard Alert Banner"]
    end

    CRON -->|Bearer token| CRON_ROUTE
    CRON_ROUTE --> HEALTH_SVC
    HEALTH_SVC --> INSTANTLY_PROV
    INSTANTLY_PROV -->|POST /accounts/warmup-analytics| INSTANTLY
    HEALTH_SVC --> HEALTH_REPO
    HEALTH_SVC --> MAILBOX_REPO
    HEALTH_SVC --> DOMAIN_REPO
    HEALTH_REPO --> DB
    MAILBOX_REPO --> DB
    DOMAIN_REPO --> DB
    WEBHOOK --> SEQ_SVC

    CUST_DASH -->|actions| HEALTH_SVC
    ADMIN_DASH -->|actions| HEALTH_SVC
    ALERT -->|getHealthDashboard| HEALTH_SVC
```

### Health Check Cron Flow

```mermaid
flowchart TD
    A[Cron triggers /api/cron/health-check] --> B{Validate CRON_SECRET}
    B -->|Invalid| Z[Return 401]
    B -->|Valid| C[Fetch active mailboxes with sequencer]

    C --> D[Group by sequencer provider]
    D --> E[For each Instantly sequencer:<br/>call getWarmupAnalytics last 7 days]

    E --> F[For each mailbox compute:<br/>inboxRate = inbox / total delivered]

    F --> G{sent >= 10?}
    G -->|No| H[Skip — insufficient data]
    G -->|Yes| I{inboxRate >= 90%?}

    I -->|Yes| J[Mark HEALTHY<br/>Clear isDegraded if was set]
    I -->|No| K[Mark DEGRADED<br/>Set isDegraded = true<br/>Set degradedAt if new]

    J --> L[Create MailboxHealthSnapshot]
    K --> L
    H --> L

    L --> M[Update Mailbox fields:<br/>healthScore, isDegraded,<br/>lastHealthCheck, degradedAt]

    M --> N[Recompute per Domain:<br/>count degraded vs active]

    N --> O{degraded > 75% of active?}
    O -->|Yes| P[Domain.isDegraded = true]
    O -->|No| Q[Domain.isDegraded = false]

    P --> R[Return summary JSON:<br/>checked / degraded / recovered]
    Q --> R
```

### Admin Suspension Flow

```mermaid
flowchart LR
    subgraph Detection
        CHECK[Health Check<br/>finds degraded] --> FLAG[Mailbox flagged<br/>isDegraded = true]
    end

    subgraph Admin Actions
        FLAG --> REVIEW[Admin reviews<br/>Health Dashboard]
        REVIEW --> SUSPEND_ONE[Suspend Mailbox]
        REVIEW --> SUSPEND_DOMAIN[Suspend Domain<br/>all mailboxes]
        REVIEW --> RECOVER[Recover Mailbox]
        REVIEW --> RECHECK[Run Check Now]
    end

    subgraph Instantly API
        SUSPEND_ONE --> PAUSE[Pause warmup<br/>in Instantly]
        SUSPEND_DOMAIN --> PAUSE
        RECOVER --> RESUME[Resume warmup<br/>in Instantly]
    end

    subgraph Database
        SUSPEND_ONE --> DB_SUSPEND[Status → SUSPENDED]
        SUSPEND_DOMAIN --> DB_SUSPEND
        RECOVER --> DB_RECOVER[Clear isDegraded<br/>Status → ACTIVE]
        RECHECK --> DB_UPDATE[Refresh health fields]
    end
```

### Data Model

```mermaid
erDiagram
    Mailbox {
        String id PK
        String email
        String status
        Float healthScore "NEW"
        Boolean isDegraded "NEW"
        DateTime lastHealthCheck "NEW"
        DateTime degradedAt "NEW"
    }

    Domain {
        String id PK
        String name
        Boolean isDegraded "NEW"
        Int degradedMailboxCount "NEW"
        Int totalActiveMailboxCount "NEW"
    }

    MailboxHealthSnapshot {
        String id PK
        String mailboxId FK
        Float healthScore
        Float inboxRate
        Float spamRate
        Int sent
        Int landedInbox
        Int landedSpam
        Int replied
        Boolean isDegraded
        DateTime checkedAt
        DateTime createdAt
    }

    Domain ||--o{ Mailbox : "has many"
    Mailbox ||--o{ MailboxHealthSnapshot : "has many"
```

### Customer Dashboard Layout

```mermaid
graph TD
    subgraph Page["Mailbox Health Page"]
        subgraph Overview["health-overview-cards.tsx"]
            CARD1[Total Active<br/>Mailboxes]
            CARD2[Healthy<br/>≥90% inbox]
            CARD3[Degraded<br/>lt 90% inbox]
        end

        subgraph DomainSummary["health-domain-summary.tsx"]
            DS[Domain breakdown<br/>with status badges]
        end

        subgraph MailboxTable["health-mailbox-table.tsx"]
            MT[Sortable table:<br/>email · score · inbox rate<br/>· status · last checked]
        end

        subgraph Detail["Inline expansion / modal"]
            TREND[7-day inbox rate trend]
            SNAPS[Last 5 snapshots]
            HELP[What does degraded mean?]
        end
    end

    CARD1 --- DomainSummary
    CARD2 --- DomainSummary
    CARD3 --- DomainSummary
    DomainSummary --- MailboxTable
    MailboxTable -->|row click| Detail
```

---

## Phase 1 — Schema Changes

### Step 1: Add health fields to Mailbox model

Add to `Mailbox` in `prisma/schema.prisma`:

```prisma
healthScore      Float?
isDegraded       Boolean   @default(false)
lastHealthCheck  DateTime?
degradedAt       DateTime?
```

### Step 2: Add health fields to Domain model

Add to `Domain` in `prisma/schema.prisma`:

```prisma
isDegraded             Boolean @default(false)
degradedMailboxCount   Int     @default(0)
totalActiveMailboxCount Int    @default(0)
```

### Step 3: Add MailboxHealthSnapshot model

New model in `prisma/schema.prisma`:

```prisma
model MailboxHealthSnapshot {
  id            String   @id @default(cuid())
  mailboxId     String
  mailbox       Mailbox  @relation(fields: [mailboxId], references: [id])
  healthScore   Float
  inboxRate     Float
  spamRate      Float
  sent          Int
  landedInbox   Int
  landedSpam    Int
  replied       Int
  isDegraded    Boolean
  checkedAt     DateTime @default(now())
  createdAt     DateTime @default(now())

  @@index([mailboxId, checkedAt])
  @@index([checkedAt])
}
```

Add relation to Mailbox:

```prisma
healthSnapshots MailboxHealthSnapshot[]
```

### Step 4: Run migration

```bash
npx prisma migrate dev --name add-mailbox-health-monitoring
```

---

## Phase 2 — Repository

### Step 5: Create `src/repositories/health.repository.ts`

Functions (~9):

1. `createHealthSnapshot(data)` — insert a snapshot row
2. `createManyHealthSnapshots(data[])` — bulk insert snapshots
3. `updateMailboxHealthFields(mailboxId, { healthScore, isDegraded, lastHealthCheck, degradedAt })` — update Mailbox
4. `updateDomainDegradedFields(domainId, { isDegraded, degradedMailboxCount, totalActiveMailboxCount })` — update Domain
5. `getDegradedMailboxes(userId?)` — query mailboxes where `isDegraded = true`
6. `getDegradedDomains(userId?)` — query domains where `isDegraded = true`
7. `getHealthSnapshots(mailboxId, { from, to })` — history for a mailbox
8. `getLatestSnapshots(mailboxIds)` — most recent snapshot per mailbox
9. `getHealthSummary(userId?)` — aggregate stats: total active, total degraded, domain breakdown

---

## Phase 3 — Service Layer

### Step 6: Create `src/services/health.service.ts`

Core function — `runHealthCheck()`:

1. Fetch all active mailboxes that have a connected sequencer (Instantly)
2. Group by sequencer provider
3. For each Instantly sequencer, call `getWarmupAnalytics()` for the last 7 days
4. For each mailbox, compute weighted inbox rate: `landedInbox / (landedInbox + landedSpam)`
5. Compare against threshold (90%)
6. Create `MailboxHealthSnapshot` records
7. Update `Mailbox.healthScore`, `isDegraded`, `lastHealthCheck`, `degradedAt`
8. Recompute domain-level: count degraded vs total active, update `Domain.isDegraded` if > 75%

Additional functions:

- `suspendMailbox(mailboxId)` — set Mailbox status to `SUSPENDED`, pause warmup in Instantly
- `recoverMailbox(mailboxId)` — clear `isDegraded`, re-enable warmup
- `suspendDomain(domainId)` — suspend all active mailboxes on domain
- `getHealthDashboard(userId?)` — aggregate data for dashboard UI
- `runSingleMailboxCheck(mailboxId)` — on-demand check for one mailbox

### Step 7: Fix `getWarmupAnalytics` in Instantly provider

In `src/services/sequencer-providers/instantly.provider.ts`:
- Currently drops the `email` key when flattening `email_date_data` entries
- Fix: include `email` field in each `WarmupAnalyticsEntry`

In `src/services/sequencer-providers/types.ts`:
- Add `email: string` to `WarmupAnalyticsEntry` type

### Step 8: Fix replyRate bug

In `src/services/sequencer.service.ts` at lines ~309 and ~377:
- `replyRate` is incorrectly set to `strategy.openRate`
- Fix: set to `strategy.replyRate`

---

## Phase 4 — Cron Endpoint

### Step 9: Create `src/app/api/cron/health-check/route.ts`

- HTTP `GET` handler
- Authenticate via `Authorization: Bearer ${CRON_SECRET}` header
- Call `healthService.runHealthCheck()`
- Return JSON summary: `{ checked, degraded, recovered, errors }`
- Add `CRON_SECRET` to `.env.example`
- External cron (e.g., cron-job.org, Vercel Cron) hits this every 6 hours

---

## Phase 5 — Validators

### Step 10: Create `src/lib/validators/health.ts`

Zod schemas:

- `suspendMailboxSchema` — `{ mailboxId: z.string().cuid() }`
- `recoverMailboxSchema` — `{ mailboxId: z.string().cuid() }`
- `suspendDomainSchema` — `{ domainId: z.string().cuid() }`
- `runHealthCheckSchema` — `{ mailboxId?: z.string().cuid().optional() }` (optional single-mailbox)
- `getHealthSnapshotsSchema` — `{ mailboxId, from?: date, to?: date }`
- `healthDashboardFilterSchema` — `{ domainId?: string, status?: 'all' | 'degraded' | 'healthy' }`

---

## Phase 6 — Server Actions

### Step 11: Create `src/actions/health.actions.ts`

Actions (~8), all using `withValidation()` and returning `ActionResult<T>`:

1. `getHealthDashboardAction()` — customer: fetch their health overview
2. `getMailboxHealthHistoryAction(mailboxId)` — snapshots for a mailbox
3. `runManualHealthCheckAction(mailboxId?)` — admin: trigger on-demand check
4. `suspendMailboxAction(mailboxId)` — admin: suspend a degraded mailbox
5. `recoverMailboxAction(mailboxId)` — admin: recover a suspended mailbox
6. `suspendDomainAction(domainId)` — admin: suspend all mailboxes on domain
7. `getAdminHealthDashboardAction()` — admin: full system health overview
8. `getDegradedMailboxesAction(filters?)` — admin: list degraded with filters

---

## Phase 7 — Customer UI

### Step 12: Add sidebar entry

In sidebar configuration:
- Add "Mailbox Health" link under existing items
- Show degraded count badge (red) when > 0

### Step 13: Create customer health page

`src/app/(dashboard)/dashboard/mailbox-health/page.tsx`

Server component:
- Fetch health dashboard data via action
- Pass serialized data to client component

### Step 14: Create health dashboard components

`src/components/health/` directory:

1. **`health-overview-cards.tsx`** — 3 stat cards: Total Active, Healthy, Degraded (with percentages)
2. **`health-mailbox-table.tsx`** — table of mailboxes with health score, inbox rate, status badge, last checked time
3. **`health-domain-summary.tsx`** — per-domain breakdown: domain name, active count, degraded count, status badge
4. **`health-score-badge.tsx`** — color-coded badge: green (≥90%), yellow (85-90%), red (<85%)
5. **`health-empty-state.tsx`** — shown when no warmup data available yet

### Step 15: Health detail for individual mailbox

Optional inline expansion or modal in the health table:
- 7-day inbox rate trend (simple bar/sparkline)
- Last 5 snapshots with sent/inbox/spam/reply counts
- "Contact Support" or informational text about what degraded means

---

## Phase 8 — Admin UI

### Step 16: Create admin health page

`src/app/admin/health/page.tsx`

Server component with admin auth check.

### Step 17: Create admin health dashboard components

`src/components/admin/` additions:

1. **`admin-health-dashboard.tsx`** — main orchestrator
2. **`admin-health-stats.tsx`** — system-wide stats: total checked, degraded count, degraded domains, last check time
3. **`admin-degraded-table.tsx`** — table with: mailbox email, domain, health score, inbox rate, degraded since, actions (Suspend / Recover / Check Now)
4. **`admin-domain-health-table.tsx`** — domains with degraded counts, "Suspend All" button when > 75% degraded

### Step 18: Admin action buttons

- **Suspend button** — calls `suspendMailboxAction`, confirms via `ConfirmDeleteDialog` pattern
- **Recover button** — calls `recoverMailboxAction`
- **Suspend Domain** — calls `suspendDomainAction`, shows count of affected mailboxes
- **Run Check Now** — calls `runManualHealthCheckAction`, shows loading state, refreshes data

---

## Phase 9 — Integration & Polish

### Step 19: Alert banner on main dashboard

On customer's main `/dashboard` page:
- If any mailboxes are degraded, show a warning banner: "X mailbox(es) have degraded deliverability. [View Health Dashboard →]"
- Use existing banner/alert pattern

### Step 20: Health badge on mailbox list

In existing mailbox list views (customer + admin):
- Add small health indicator dot/badge next to mailbox status
- Green = healthy, Yellow = warning, Red = degraded

### Step 21: Health badge on mailbox detail pages

On both admin and customer mailbox detail:
- Show health score and last check time in info section
- If degraded, show warning callout with explanation

### Step 22: Admin sidebar health entry

Add "Health Monitor" to admin sidebar with degraded count badge.

---

## Implementation Order

Build bottom-up per AGENT.md:

```
Schema → Migration → Repository → Service → Cron → Validators → Actions → Customer UI → Admin UI → Integration
```

Estimated: ~15 files, ~2000 lines of new code.

---

## File Manifest

| File | Type | Purpose |
|---|---|---|
| `prisma/schema.prisma` | Modified | Add health fields + MailboxHealthSnapshot |
| `src/repositories/health.repository.ts` | New | Health data access (9 functions) |
| `src/services/health.service.ts` | New | Core health logic (6 functions) |
| `src/services/sequencer-providers/instantly.provider.ts` | Modified | Fix warmup analytics email field |
| `src/services/sequencer-providers/types.ts` | Modified | Add email to WarmupAnalyticsEntry |
| `src/services/sequencer.service.ts` | Modified | Fix replyRate bug |
| `src/app/api/cron/health-check/route.ts` | New | Cron endpoint |
| `src/lib/validators/health.ts` | New | Zod schemas |
| `src/actions/health.actions.ts` | New | 8 server actions |
| `src/app/(dashboard)/dashboard/mailbox-health/page.tsx` | New | Customer health page |
| `src/components/health/health-overview-cards.tsx` | New | Stat cards |
| `src/components/health/health-mailbox-table.tsx` | New | Mailbox health table |
| `src/components/health/health-domain-summary.tsx` | New | Domain breakdown |
| `src/components/health/health-score-badge.tsx` | New | Color-coded badge |
| `src/components/health/health-empty-state.tsx` | New | Empty state |
| `src/components/admin/admin-health-dashboard.tsx` | New | Admin orchestrator |
| `src/components/admin/admin-health-stats.tsx` | New | System-wide stats |
| `src/components/admin/admin-degraded-table.tsx` | New | Degraded mailbox table |
| `src/components/admin/admin-domain-health-table.tsx` | New | Domain health table |
| `src/app/admin/health/page.tsx` | New | Admin health page |

---

## Thresholds & Constants

```typescript
export const HEALTH_CONSTANTS = {
  INBOX_RATE_THRESHOLD: 0.90,       // 90% — below = degraded
  DOMAIN_DEGRADED_RATIO: 0.75,     // 75% — above = domain flagged
  CHECK_INTERVAL_HOURS: 6,
  ANALYTICS_LOOKBACK_DAYS: 7,
  MIN_SENT_FOR_EVALUATION: 10,     // skip mailboxes with < 10 sent in window
} as const;
```
