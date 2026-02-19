# AGENT.md — coldBirds

> This file is the single source of truth for all development standards, architecture decisions, and coding conventions in this project. **All agents and developers MUST follow these rules. No exceptions.**

---

## 1. Project Overview

- **Name:** coldBirds
- **Type:** Full-stack web application
- **Framework:** Next.js 16 (App Router, RSC, React Compiler enabled)
- **Language:** TypeScript (strict mode)
- **UI:** shadcn/ui (new-york style) + Tailwind CSS v4 + Lucide icons
- **Database:** PostgreSQL via Prisma ORM (v7+, `prisma-client` generator)
- **Path alias:** `@/*` → `./src/*`

---

## 2. Engineering Principles

### 2.1 SOLID — Strictly Enforced

| Principle | Rule |
|---|---|
| **S — Single Responsibility** | Every file, function, component, and module does ONE thing. No god files. |
| **O — Open/Closed** | Extend behavior via composition, props, and generics — never modify existing working abstractions. |
| **L — Liskov Substitution** | Subtypes and component variants must be fully interchangeable with their base contracts. |
| **I — Interface Segregation** | Define small, focused TypeScript interfaces. Never force consumers to depend on methods they don't use. |
| **D — Dependency Inversion** | High-level modules depend on abstractions (interfaces/types), not concrete implementations. Inject dependencies; never hard-couple to infrastructure. |

### 2.2 Additional Principles

- **DRY** — Eliminate duplication. Extract shared logic into utilities, hooks, or services.
- **KISS** — Prefer the simplest correct approach. No premature abstraction.
- **YAGNI** — Don't build what isn't needed right now.
- **Fail Fast** — Validate inputs at boundaries. Throw early with clear error messages.
- **Composition over Inheritance** — Always.

---

## 3. Tech Stack & Versions

| Layer | Technology | Version |
|---|---|---|
| Runtime | Node.js | ≥ 20 |
| Framework | Next.js (App Router) | 16.x |
| Language | TypeScript | 5.9+ (strict) |
| UI Library | React | 19.x |
| Components | shadcn/ui (new-york) | latest |
| Styling | Tailwind CSS | v4 |
| Icons | Tabler Icons (primary), Lucide React (shadcn) | latest |
| ORM | Prisma | 7.x |
| Database | PostgreSQL | 15+ |
| HTTP Client | Axios | latest |
| Validation | Zod | 4.x |
| DNS/CDN | Cloudflare SDK (`cloudflare` npm) | latest |
| Email | Resend SDK | latest |
| File Storage | AWS S3 (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) | latest |
| Auth | NextAuth v5 (Auth.js) | beta |
| Package Manager | npm | latest |

---

## 4. Directory Structure

```
src/
├── app/                          # Next.js App Router (routes, layouts, pages)
│   ├── (auth)/                   # Route group: auth-related pages
│   ├── (dashboard)/              # Route group: main app pages
│   ├── api/                      # API route handlers
│   │   └── [domain]/
│   │       └── route.ts          # One route file per resource
│   ├── globals.css               # Global styles + Tailwind directives
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Landing page
│
├── components/                   # React components
│   ├── ui/                       # shadcn/ui primitives (auto-generated, don't edit)
│   ├── forms/                    # Form components (one per form)
│   ├── layouts/                  # Layout shells, navbars, sidebars
│   └── [feature]/                # Feature-scoped composite components
│
├── hooks/                        # Custom React hooks
│   └── use-[name].ts
│
├── lib/                          # Shared utilities & infrastructure
│   ├── utils.ts                  # General utility functions (cn, etc.)
│   ├── db.ts                     # Prisma client singleton
│   ├── http.ts                   # Axios HTTP client (singleton, typed wrapper)
│   ├── constants.ts              # App-wide constants
│   └── validators/               # Zod schemas — ONE file per domain entity
│       ├── shared.ts             # Shared schema fragments (password, email, id)
│       ├── auth.ts               # Auth schemas (login, signup, reset)
│       ├── customer.ts           # Customer schemas
│       ├── domain.ts             # Domain schemas
│       ├── mailbox.ts            # Mailbox schemas
│       └── virtual-profile.ts    # Virtual profile schemas
│
├── services/                     # Business logic layer (server-side)
│   └── [domain].service.ts       # One service per domain entity
│
├── repositories/                 # Data access layer (Prisma queries)
│   └── [domain].repository.ts    # One repository per domain entity
│
├── actions/                      # Next.js Server Actions
│   ├── helpers.ts                # Shared action utilities (extractFieldErrors, withValidation)
│   └── [domain].actions.ts       # One file per domain entity
│
└── types/                        # Shared TypeScript types & interfaces
    ├── index.ts                  # Re-exports
    └── [domain].types.ts         # One file per domain entity

prisma/
├── schema.prisma                 # Database schema
├── migrations/                   # Prisma migrations
└── seed.ts                       # Database seed script (if needed)
```

### 4.1 Directory Rules

- **One concern per directory.** Don't mix services into components or repositories into actions.
- **Feature folders** inside `components/` are allowed for composite UI grouping.
- **No barrel exports** (`index.ts` re-exporting everything) except in `types/`.
- **Co-locate tests** next to source files: `[name].spec.ts` beside `[name].ts` (or `[name].spec.tsx` for components).

### 4.2 Anti-Duplication Rules — STRICTLY ENFORCED

| Rule | Enforcement |
|---|---|
| **No duplicate functions** | If a utility function is used in 2+ files, extract it into `lib/` or `actions/helpers.ts`. |
| **No duplicate schemas** | Shared Zod fragments (password, email, id) MUST live in `validators/shared.ts` and be composed. |
| **No duplicate HTTP logic** | ALL external API calls go through `lib/http.ts` (Axios). Never use raw `fetch` for external APIs. |
| **No duplicate validation logic** | `extractFieldErrors()` exists ONCE in `actions/helpers.ts`. Import it — never re-implement. |
| **No duplicate email templates** | Email templates use a shared layout builder. Adding a new email type = adding one config object, NOT a new function. |
| **One validator file per domain** | Never put customer + domain + mailbox schemas in the same file. Split by domain entity (ISP). |

### 4.3 HTTP Client Rules

- **ALL external HTTP calls** MUST use the Axios client from `lib/http.ts`.
- **Cloudflare API**: Use the `cloudflare` npm package. Never use raw `fetch` for Cloudflare.
- **Resend API**: Use the `resend` SDK (already used).
- **Custom APIs**: Use the Axios instance from `lib/http.ts` with typed request/response.
- **Never call `fetch()` directly** for external services. Internal Next.js routes may use `fetch`.

---

## 5. Coding Standards

### 5.1 TypeScript

- **Strict mode** is ON. Never use `any`. Use `unknown` + type narrowing when type is uncertain.
- Prefer `interface` for object shapes that may be extended; use `type` for unions, intersections, and mapped types.
- All functions must have explicit return types (except trivial React components returning JSX).
- Use `const` by default. Use `let` only when reassignment is required. Never use `var`.
- Use `readonly` for properties that shouldn't change.
- Prefer `enum` alternatives: use `as const` objects + derived types.
- All errors must be typed — never catch and ignore silently.

```typescript
// ✅ Good: const object + type derivation
const STATUS = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  ARCHIVED: "ARCHIVED",
} as const;

type Status = (typeof STATUS)[keyof typeof STATUS];

// ❌ Bad: TypeScript enum
enum Status {
  ACTIVE,
  INACTIVE,
}
```

### 5.2 Naming Conventions

| Item | Convention | Example |
|---|---|---|
| Files (components) | `kebab-case.tsx` | `mailbox-card.tsx` |
| Files (non-components) | `kebab-case.ts` | `mailbox.service.ts` |
| React Components | `PascalCase` | `MailboxCard` |
| Functions / Variables | `camelCase` | `getMailboxById` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_RETRY_COUNT` |
| Types / Interfaces | `PascalCase` | `MailboxConfig` |
| Hooks | `camelCase` with `use` prefix | `useMailbox` |
| Server Actions | `camelCase` with verb prefix | `createMailbox` |
| CSS Variables | `kebab-case` | `--sidebar-width` |
| Database tables | `PascalCase` (Prisma default) | `Mailbox` |
| Database columns | `camelCase` (Prisma default) | `createdAt` |

### 5.3 File Size Limits

- **Components:** Max ~150 lines. Extract sub-components if larger.
- **Services / Repositories:** Max ~200 lines. Split by sub-domain if larger.
- **Utility files:** Max ~100 lines. Group by concern.

---

## 6. Architecture Layers

```
┌─────────────────────────────────────────┐
│            UI Layer (React)             │
│  Pages · Layouts · Components · Hooks   │
├─────────────────────────────────────────┤
│         Action Layer (Server)           │
│  Server Actions · API Routes            │
│  (validation, auth checks, orchestrate) │
├─────────────────────────────────────────┤
│        Service Layer (Business)         │
│  Domain logic · Rules · Calculations    │
├─────────────────────────────────────────┤
│       Repository Layer (Data)           │
│  Prisma queries · Data mapping          │
├─────────────────────────────────────────┤
│          Database (PostgreSQL)          │
└─────────────────────────────────────────┘
```

### 6.1 Layer Rules

1. **UI → Actions only.** Components never call services or repositories directly.
2. **Actions → Services → Repositories.** Actions validate input, call services; services contain business logic, call repositories.
3. **Repositories → Prisma only.** Repositories are the only layer that imports `prisma`.
4. **No circular dependencies.** Lower layers never import from upper layers.
5. **Return DTOs from actions.** Never leak Prisma models to the client.

---

## 7. React & Next.js Patterns

### 7.1 Server vs Client Components

- **Default to Server Components (RSC).** Only add `"use client"` when the component needs browser APIs, event handlers, or React hooks (`useState`, `useEffect`, etc.).
- Keep `"use client"` components small — push state to the leaf, keep layouts and data-fetching on the server.
- Never import server-only code into client components.

### 7.2 Server Actions

```typescript
// src/actions/mailbox.actions.ts
"use server";

import { z } from "zod";
import { createMailboxSchema } from "@/lib/validators/mailbox";
import { withValidation } from "@/actions/helpers";
import { addMailbox } from "@/services/mailbox.service";

// Use withValidation() helper — NEVER re-implement extractFieldErrors
export async function createMailboxAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  return withValidation(createMailboxSchema, {
    emailAddress: formData.get("emailAddress"),
    password: formData.get("password"),
    // ...
  }, (data) => addMailbox(data));
}
```

### 7.3 Data Fetching

- Use `async` Server Components for data fetching (no `useEffect` + `fetch` pattern).
- Use `unstable_cache` or Next.js `fetch` caching for expensive queries.
- Co-locate data fetching close to where data is consumed.

### 7.4 Error Handling

- Use `error.tsx` boundaries per route segment.
- Use `loading.tsx` or `<Suspense>` for streaming.
- Server Actions return `{ success: boolean; data?: T; error?: string }` — never throw.

### 7.5 Component Patterns

```typescript
// ✅ Good: Small, focused, typed props
interface MailboxCardProps {
  readonly mailbox: MailboxSummary;
  readonly onSelect?: (id: string) => void;
}

export function MailboxCard({ mailbox, onSelect }: MailboxCardProps) {
  return (/* JSX */);
}

// ❌ Bad: Untyped, doing too much, using `any`
export default function Card({ data }: any) { ... }
```

---

## 8. UI & Styling

### 8.1 shadcn/ui

- **Always use shadcn/ui components** before building custom ones.
- Import from `@/components/ui/[component]`.
- Do NOT edit files inside `components/ui/` — they are generated by the `shadcn` CLI.
- To customize, wrap shadcn components in your own composite components.

### 8.2 Tailwind CSS

- Use Tailwind utility classes directly in JSX. Avoid custom CSS unless absolutely necessary.
- Use the `cn()` utility from `@/lib/utils` for conditional classes.
- Use CSS variables (defined in `globals.css`) for theme tokens.
- Responsive design: mobile-first (`sm:`, `md:`, `lg:` breakpoints).
- Dark mode: use `dark:` variant with CSS variable theming.

### 8.3 Layout

- Use CSS Grid and Flexbox via Tailwind.
- Consistent spacing scale: stick to Tailwind's default spacing.
- All interactive elements must have visible focus states and accessible labels.

### 8.4 Shared UI Components (`src/components/shared/`)

These are project-wide reusable components. **Always use them instead of reimplementing patterns:**

| Component | Purpose | Replaces |
|---|---|---|
| `PageHeader` | Standard page header with title + description + action slot | Duplicated header `<div>` blocks in list pages |
| `EmptyState` | Empty state card with icon, title, description, action button | Duplicated empty-state patterns in list components |
| `ConfirmDeleteDialog` | Controlled AlertDialog for delete confirmations | 9+ inline AlertDialog patterns |
| `FormErrorBanner` | Top-level form error banner from `ActionResult` | Duplicated `bg-destructive/10` error blocks |
| `FieldError` | Single field validation error message | Duplicated `text-destructive` field error blocks |
| `SubmitButton` | Submit button with Tabler loading spinner | Duplicated Loader2 + Button patterns in 8+ forms |
| `AuthSuccessCard` | Success card with check icon for auth flows | 3+ duplicated CheckCircle2 + Card patterns |
| `StatusBadge` / `StatusDot` / `ProviderBadge` | Mailbox status/provider display | Inline badge configs in mailbox components |
| `ComingSoonGrid` | Placeholder page layout for unbuilt features | Duplicated analytics/settings page structure |
| `ImageUpload` | Drag-and-drop / click image uploader (S3 presigned URL) | Manual photo URL text input fields |
| `SettingsCard` | Collapsible settings section with icon, title, description, animated expand/collapse | Inline Collapsible + Card + CardHeader patterns on settings pages |

**Import via barrel:** `import { PageHeader, EmptyState, ImageUpload, SettingsCard } from "@/components/shared";`

### 8.5 Shared UI Constants (`src/lib/ui-constants.ts`)

All display-related configuration constants live here:

- `MAILBOX_STATUS_CONFIG` — color, bg, label per status
- `MAILBOX_STATUS_OPTIONS` — options for Select dropdowns
- `MAILBOX_PROVIDER_CONFIG` — icon, label per provider
- `MAILBOX_PROVIDER_OPTIONS` — options for Select dropdowns
- `DNS_STATUS_VARIANT` — Badge variant per DNS status
- `GENDER_OPTIONS` — options for gender Select
- `CUSTOMER_STATUS_OPTIONS` — options for customer status Select

### 8.6 Shared UI Types (`src/types/ui.types.ts`)

Flat, serializable types for passing data from server pages to client components:

- `CustomerOption`, `DomainOption`, `ProfileOption` — lightweight Select dropdown types
- `MailboxRow`, `DomainRow`, `ProfileRow`, `CustomerRow` — table/list row types

### 8.7 Icons

- **Primary:** Tabler Icons (`@tabler/icons-react`) for ALL custom components.
- **Exception:** Lucide React icons are used ONLY inside `components/ui/` (shadcn auto-generated). Never import Lucide in feature components.
- When replacing a Lucide icon, use the Tabler equivalent (e.g., `Loader2` → `IconLoader2`, `CheckCircle2` → `IconCircleCheck`).

### 8.8 Hooks

- `useServerAction` (`src/hooks/use-server-action.ts`) — Wraps `startTransition` + toast + router.refresh/redirect. Use this for ALL server action calls in client components that need refresh/toast behavior. Returns `{ execute, isPending }`.
- `useMobile` (`src/hooks/use-mobile.ts`) — Detects mobile viewport.

### 8.9 Data Serialization

- Use `serializeForClient()` from `@/lib/utils` in server pages to strip Prisma metadata.
- **Never** use `JSON.parse(JSON.stringify(...))` directly — always use the typed helper.

### 8.10 File Uploads (S3 Presigned URLs)

| Layer | File | Responsibility |
|---|---|---|
| Service | `services/s3.service.ts` | S3 client singleton, presigned URL generation, validation |
| Action | `actions/upload.actions.ts` | `getPresignedUploadUrlAction()` — server action returning `{ uploadUrl, publicUrl }` |
| Component | `components/shared/image-upload.tsx` | Drag-and-drop + click-to-browse uploader |

**Flow:** Client selects file → calls server action for presigned URL → PUTs file directly to S3 → stores public URL.

- Env vars: `AWS_ACCESS_KEY`, `AWS_ACCESS_SECRET`, `AWS_S3_BUCKET`
- Bucket: `cold-birds` (publicly readable), region `us-east-1`
- Allowed types: JPEG, PNG, WebP, GIF. Max 5MB.
- Key pattern: `{folder}/{uuid}.{ext}`

---

## 9. Database & Prisma

### 9.1 Schema Conventions

- Use `@id @default(cuid())` for primary keys.
- Always include `createdAt DateTime @default(now())` and `updatedAt DateTime @updatedAt`.
- Use `@unique` and `@@index` explicitly — don't rely on defaults.
- Define relations with explicit foreign key fields.
- Use `@map` and `@@map` for custom table/column names only when interfacing with legacy databases.

### 9.2 Prisma Client

- Singleton pattern in `src/lib/db.ts`:

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

### 9.3 Migrations

- Always create named migrations: `npx prisma migrate dev --name descriptive-name`.
- Never edit migration files after they've been applied.
- Review generated SQL before applying.

---

## 10. Error Handling & Validation

### 10.1 Input Validation

- Validate ALL external input (forms, API params, query strings) at the action/API layer.
- Use Zod schemas defined in `src/lib/validators/[domain].ts`.
- Share validation schemas between client and server when possible.

### 10.2 Error Types

```typescript
// src/types/errors.ts
export interface ActionResult<T = void> {
  readonly success: boolean;
  readonly data?: T;
  readonly error?: string;
  readonly fieldErrors?: Record<string, string[]>;
}
```

### 10.3 Rules

- **Never swallow errors silently.** Always log or return them.
- **Never expose internal errors to users.** Return user-friendly messages.
- **Use typed error results** — no `try/catch` as control flow in service layers (use Result types).

---

## 11. Security

- Sanitize all user input before database operations.
- Use parameterized queries only (Prisma handles this).
- Never expose sensitive data (secrets, internal IDs, stack traces) in API responses.
- Validate authorization in every Server Action and API route.
- Use environment variables for all secrets — never commit `.env` files.
- Set proper CORS, CSP, and security headers in `next.config.ts`.

---

## 12. Performance

- Minimize `"use client"` surface area.
- Use `React.lazy` / dynamic imports for heavy client components.
- Optimize images with `next/image`.
- Use database indexes for frequently queried columns.
- Implement pagination for list endpoints — never return unbounded results.
- Use `select` in Prisma queries — never fetch entire rows when only specific fields are needed.

---

## 13. Git & Workflow

- **Commits:** Conventional Commits format — `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`.
- **Branches:** `feat/description`, `fix/description`, `refactor/description`.
- **No commented-out code** in commits.
- **No `console.log`** in production code (use a proper logger if needed).
- **No `TODO` without a linked issue/ticket.**

---

## 14. Pre-Implementation Checklist

Before writing any feature code, the agent MUST:

1. [ ] Read this `AGENT.md` fully.
2. [ ] Understand the feature requirements and clarify ambiguities.
3. [ ] Identify which layers are affected (UI, Actions, Services, Repositories, DB).
4. [ ] Plan the types/interfaces first.
5. [ ] Plan the database schema changes (if any).
6. [ ] **Write tests FIRST** (TDD): Define expected inputs, outputs, and behaviors as failing unit tests.
7. [ ] Implement bottom-up: Schema → Repository → Service → Action → UI — making tests pass at each layer.
8. [ ] Validate the feature works end-to-end.
9. [ ] Ensure no TypeScript errors (`tsc --noEmit`).
10. [ ] Ensure no lint errors (`eslint`).
11. [ ] Ensure all tests pass (`npm test`).
12. [ ] If a new cron endpoint was added: update `docs/CRON.md` and `scripts/deploy-crons.sh`.

---

## 15. Do NOT

- ❌ Use `any` type.
- ❌ Use `enum` (use `as const` + type derivation).
- ❌ Use `useEffect` for data fetching (use Server Components).
- ❌ Import Prisma client outside `repositories/` layer.
- ❌ Put business logic in components or actions.
- ❌ Create components over 150 lines.
- ❌ Skip input validation.
- ❌ Use inline styles.
- ❌ Commit `.env` files.
- ❌ Use `default export` for components (use named exports).
- ❌ Use `React.FC` type (use plain function with typed props).
- ❌ Mix server and client code in the same file.
- ❌ Ignore TypeScript errors or suppress with `@ts-ignore`.
- ❌ Duplicate `extractFieldErrors()` — import from `actions/helpers.ts`.
- ❌ Put multiple domain schemas in one validator file.
- ❌ Use raw `fetch()` for external APIs — use Axios or official SDK.
- ❌ Copy-paste email template HTML — use the template builder.
- ❌ Duplicate Zod password/email fragments — compose from `validators/shared.ts`.
- ❌ Create a function that already exists elsewhere — search first.
- ❌ Import Lucide icons in feature components — use Tabler Icons.
- ❌ Use `JSON.parse(JSON.stringify(...))` — use `serializeForClient()`.
- ❌ Reimplement error banners, field errors, or delete dialogs — use shared components.
- ❌ Use `useTransition` + toast + router.refresh manually — use `useServerAction` hook.
- ❌ Write feature code without corresponding tests.
- ❌ Skip writing tests for new services, repositories, actions, hooks, or utility functions.
- ❌ Use `test` instead of `spec` in test filenames — always use `[name].spec.ts`.

---

## 16. Do

- ✅ Use Server Components by default.
- ✅ Use shadcn/ui for all UI primitives.
- ✅ Use Tailwind CSS for styling.
- ✅ Use `cn()` for conditional class merging.
- ✅ Use named exports everywhere.
- ✅ Use `readonly` for props and immutable data.
- ✅ Use Zod for validation with schemas split per domain entity.
- ✅ Use the Repository → Service → Action pattern.
- ✅ Return `ActionResult<T>` from all Server Actions.
- ✅ Add `createdAt` and `updatedAt` to every model.
- ✅ Use `cuid()` for IDs.
- ✅ Handle loading and error states in UI.
- ✅ Write self-documenting code with clear naming.
- ✅ Use Axios (`lib/http.ts`) for ALL external HTTP requests.
- ✅ Use `cloudflare` npm package for Cloudflare API calls.
- ✅ Use `withValidation()` helper in Server Actions for parse + call.
- ✅ Compose Zod schemas from shared fragments in `validators/shared.ts`.
- ✅ Search existing code before creating any new utility/helper function.
- ✅ Use `useServerAction` hook for server action calls in client components.
- ✅ Use shared components from `@/components/shared` (PageHeader, EmptyState, SettingsCard, etc.).
- ✅ Use `SettingsCard` for all new cards on the Settings page — never build raw Collapsible + Card patterns inline.
- ✅ Use `serializeForClient()` in server pages to pass data to client components.
- ✅ Use Tabler Icons (`@tabler/icons-react`) in all feature components.
- ✅ Use constants from `ui-constants.ts` for status configs, badge variants, dropdown options.
- ✅ **Write tests first** (TDD) — define expected behavior before writing implementation.
- ✅ Co-locate test files: `[name].spec.ts` next to `[name].ts`. Use `describe`/`it` blocks with clear intent.
- ✅ Every new service, repository, action, hook, and utility MUST have a corresponding `.spec.ts` file.
- ✅ Run `npm test` and ensure all tests pass before marking a task complete.
- ✅ When creating a new cron API route (`src/app/api/cron/`): add it to `docs/CRON.md` (endpoint, schedule, purpose, manual curl) AND `scripts/deploy-crons.sh` (crontab entry + log file).
- ✅ Every cron API route MUST include Sentry cron check-ins using `Sentry.captureCheckIn()` with upsert monitor config. Pattern: send `in_progress` before work, `ok` on success, `error` on failure/exception. Always pass a `MONITOR_CONFIG` object with `schedule`, `checkinMargin`, `maxRuntime`, `timezone`, `failureIssueThreshold`, and `recoveryThreshold`. Catch exceptions with `Sentry.captureException(err)` before re-throwing. See existing cron routes for reference.

---

## 17. Post-Task Self-Review Checklist

**At the end of every task**, before reporting completion, perform these checks on all files changed during the task:

1. **SOLID Principles Audit**
   - **S** — Single Responsibility: Does each file/function do exactly one thing? If a file exceeds ~200 lines, should anything be extracted?
   - **O** — Open/Closed: Can the code be extended without modifying existing logic (e.g., config arrays, maps instead of if/else chains)?
   - **L** — Liskov Substitution: Are interfaces/types used correctly without breaking substitutability?
   - **I** — Interface Segregation: Are prop interfaces minimal? No unused props passed through?
   - **D** — Dependency Inversion: Do high-level modules depend on abstractions (services, repositories) not concrete implementations?

2. **Reusability Check**
   - Did I check for existing shared components (`@/components/shared`) before creating new UI patterns?
   - Did I check for existing utility functions (`lib/utils.ts`, `lib/ui-constants.ts`) before writing new helpers?
   - If I modified a component, could the change be extracted into a reusable shared component for future use?
   - Are there any duplicated patterns across the changed files that should be consolidated?

3. **Strict Type & Lint Verification**
   - Run `npx tsc --noEmit` — zero errors (ignore pre-existing sentry-example-api error).
   - Run `npx eslint` on all changed files — zero errors, zero warnings.
   - No `any` types introduced. No `as` type assertions unless absolutely necessary with a comment explaining why.
   - All new functions have explicit return types or are inferable without ambiguity.

4. **Test Verification**
   - Every new file (service, repository, action, hook, utility) has a co-located `.spec.ts` test file.
   - Run `npm test` — all tests pass, zero failures.
   - Tests clearly describe WHAT they test (use descriptive `describe`/`it` blocks).
   - Test coverage meets expected boundaries: services/repos ≥90%, actions ≥80%, components ≥70%.

**Do not mark a task as complete until all four checks pass.**

---

## 18. Testing Standards

### 18.1 Philosophy — Test-Driven Development (TDD)

Every new feature follows the **Red → Green → Refactor** cycle:

1. **Red:** Write failing tests that define expected behavior, inputs, outputs, and edge cases.
2. **Green:** Write the minimum implementation to make all tests pass.
3. **Refactor:** Clean up the implementation while keeping tests green.

Tests are **not an afterthought** — they are the **first artifact** of every feature. The test file defines the contract before the implementation exists.

### 18.2 Test File Naming & Location

| Source File | Test File | Location |
|---|---|---|
| `mailbox.service.ts` | `mailbox.service.spec.ts` | Same directory |
| `mailbox.repository.ts` | `mailbox.repository.spec.ts` | Same directory |
| `mailbox.actions.ts` | `mailbox.actions.spec.ts` | Same directory |
| `use-server-action.ts` | `use-server-action.spec.ts` | Same directory |
| `utils.ts` | `utils.spec.ts` | Same directory |
| `mailbox-card.tsx` | `mailbox-card.spec.tsx` | Same directory |

- **File naming:** Always `[module-name].spec.ts` (or `.spec.tsx` for components). Never `.test.ts`.
- **Co-located:** Test files live next to the source file they test. Never in a separate `__tests__/` directory.

### 18.3 Test Structure

Every test file follows this structure:

```typescript
// mailbox.service.spec.ts
import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// Mock dependencies (repositories, external services)
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/lib/db");

import { createMailbox, getMailboxById } from "./mailbox.service";
import type { CreateMailboxInput } from "@/types/mailbox.types";

describe("MailboxService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createMailbox", () => {
    it("should create a mailbox with valid input", async () => {
      // Arrange
      const input: CreateMailboxInput = { /* ... */ };
      // Act
      const result = await createMailbox(input);
      // Assert
      expect(result).toBeDefined();
      expect(result.emailAddress).toBe(input.emailAddress);
    });

    it("should throw when email already exists", async () => {
      // Arrange, Act, Assert
    });
  });
});
```

Rules:
- **`describe` blocks** group by module/class, then by function/method.
- **`it` blocks** describe behavior in plain English: `"should [expected behavior] when [condition]"`.
- **AAA pattern:** Every test body follows Arrange → Act → Assert.
- **One assertion concept per test.** Multiple `expect` calls are fine if they assert the same logical outcome.
- **No test logic** — no `if/else`, no loops in tests. Each scenario gets its own `it` block.

### 18.4 What to Test — Per Layer

| Layer | What to Test | What to Mock |
|---|---|---|
| **Repository** | Query correctness, filtering, soft-delete scoping, edge cases | Prisma client (`@/lib/db`) |
| **Service** | Business logic, validation rules, error handling, edge cases | Repositories, external services |
| **Action** | Auth checks, validation (Zod), correct service delegation, ActionResult shape | Services, auth helpers |
| **Hook** | State transitions, callback invocations, return values | Server actions, router |
| **Utility** | Pure function correctness, edge cases, type narrowing | Nothing (pure functions) |
| **Component** | Rendering, user interactions, conditional display, accessibility | Server actions, hooks, data |

### 18.5 Test Coverage Targets

| Layer | Minimum Coverage |
|---|---|
| Services | ≥ 90% |
| Repositories | ≥ 90% |
| Actions | ≥ 80% |
| Hooks | ≥ 80% |
| Utilities | ≥ 95% |
| Components | ≥ 70% |

### 18.6 Mocking Rules

- **Mock at boundaries only.** Mock repositories in services, mock services in actions. Never mock internal functions of the module under test.
- **Use `jest.mock()`** for module-level mocking. Use `jest.spyOn()` for selective method mocking.
- **Type your mocks.** Use `jest.MockedFunction<typeof fn>` to preserve type safety.
- **Reset mocks** in `beforeEach` with `jest.clearAllMocks()`.
- **Never mock what you own** at the same layer — test the real code. Only mock cross-layer dependencies.

### 18.7 Frontend (Component) Testing

- Use `@testing-library/react` for component tests.
- Test **behavior**, not implementation details. Query by role, label, or text — not by class or test-id.
- Test: renders correctly, responds to user events, shows loading/error states, calls actions on submit.
- Do NOT test: CSS styles, internal state values, component lifecycle details.

### 18.8 Test-First Feature Workflow

When implementing a new feature:

```
1. Define types/interfaces
2. Write repository.spec.ts  → define expected queries/returns
3. Write service.spec.ts     → define business logic expectations  
4. Write actions.spec.ts     → define validation + auth + delegation
5. Write component.spec.tsx  → define UI behavior expectations
6. Implement: schema → repo → service → action → UI (making tests pass at each step)
7. Run full suite: npm test
8. Verify: tsc --noEmit && eslint
```

### 18.9 Running Tests

```bash
# Run all tests
npm test

# Run tests for a specific file
npx jest src/services/mailbox.service.spec.ts

# Run tests matching a pattern
npx jest --testPathPattern="mailbox"

# Run with coverage report
npx jest --coverage

# Watch mode during development
npx jest --watch
```

### 18.10 Anti-Patterns — Never Do

- ❌ Write implementation before tests.
- ❌ Write tests that test implementation details instead of behavior.
- ❌ Use `.test.ts` naming — always use `.spec.ts`.
- ❌ Put tests in a separate `__tests__/` directory — co-locate with source.
- ❌ Skip writing tests for "simple" functions — all exported functions need tests.
- ❌ Write tests that depend on execution order of other tests.
- ❌ Use `any` in test files — tests follow the same strict TypeScript rules.
- ❌ Leave `it.skip` or `it.todo` in committed code without a linked issue.
- ❌ Mock the module under test — only mock its dependencies.
- ❌ Write snapshot tests for dynamic content — use explicit assertions.

### 18.11 PO-Driven Feature Testing Workflow

When a Product Owner (PO) requests a feature, the agent follows this structured workflow to ensure every PO expectation is tested, no breaking changes are introduced, and all code meets strict quality standards.

#### Step A — Requirement Intake

1. PO provides: feature name, expected behaviors (user stories or acceptance criteria), edge cases, constraints.
2. Agent translates each requirement into a testable statement using the **Given/When/Then** format:
   - `"Given [context], when [action], then [expected outcome]"`
3. Agent lists all requirements back to confirm understanding before writing any code.

#### Step B — Acceptance Test Design (Before Any Code)

1. Agent creates test files for each affected layer, with `describe` blocks mapping 1:1 to PO requirements.
2. Each `it` block is a PO-stated behavior — written as a concrete, runnable failing test.
3. Agent identifies and adds:
   - **Edge cases** the PO may not have stated (null inputs, empty lists, boundary values).
   - **Error paths** (auth failures, validation errors, missing data).
   - **Regression guards** for existing behavior that could break.
4. Tests are organized:

```typescript
describe("FeatureName", () => {
  describe("PO Requirement: [exact requirement text]", () => {
    it("should [expected behavior] when [condition]", () => { /* ... */ });
    it("should [expected behavior] when [edge case]", () => { /* ... */ });
  });

  describe("Breaking Point Analysis", () => {
    it("should not break [existing behavior] when new feature is active", () => { /* ... */ });
  });

  describe("Error Handling", () => {
    it("should return error when [invalid input]", () => { /* ... */ });
    it("should return auth error when unauthenticated", () => { /* ... */ });
  });
});
```

#### Step C — Breaking Point Analysis

Before writing implementation, agent reviews existing code the feature touches:

1. **Identify affected modules** — which repos, services, actions, components change?
2. **Document breaking points** as comments at the top of test files:
   ```typescript
   /**
    * Breaking Point Analysis:
    * - mailbox.repository.ts: new query field added — existing findAll must still work
    * - mailbox.service.ts: new validation rule — existing create must not regress
    * - MailboxCard component: new prop — existing renders must not break
    */
   ```
3. **Write regression tests** for each breaking point — these run alongside the new feature tests.

#### Step D — Layer-by-Layer Test Writing (Red Phase)

Bottom-up, using typed mock factories from `@/test-utils`:

| Order | File | Pattern |
|-------|------|---------|
| 1 | `[name].repository.spec.ts` | Mock `@/lib/db`, test query shapes, filters, soft-delete scoping, user scoping |
| 2 | `[name].service.spec.ts` | Mock repos, test business logic, validation, error handling, ActionResult shapes |
| 3 | `[name].actions.spec.ts` | Mock services + `@/lib/auth`, test auth guards, Zod validation, service delegation |
| 4 | `[name].spec.tsx` | Mock actions/hooks, test rendering, user interactions, loading/error states |

Every test uses:
- **AAA pattern** (Arrange → Act → Assert)
- **Typed factories** (`buildMailbox()`, `buildCustomer()`, etc.)
- **Action helpers** (`mockSession()`, `expectActionSuccess()`, `expectFieldErrors()`)

#### Step E — Implementation (Green Phase)

1. Implement bottom-up: Schema → Repository → Service → Action → UI.
2. After each layer, run that layer's tests: `npx jest [file].spec.ts`.
3. **No advancing to the next layer with failing tests.** Fix until green.
4. When all layer tests pass, run full suite: `npm test`.

#### Step F — Refactor + SOLID Audit

1. Refactor implementation while keeping all tests green.
2. Run the full SOLID audit (Section 17, check 1).
3. Check file sizes (components < 150 lines, services < 200 lines).
4. Extract shared logic if any patterns duplicated across files.

#### Step G — Full Verification Pipeline

Run in order — all must pass:

```bash
# 1. All tests pass
npm test

# 2. Zero TypeScript errors
npx tsc --noEmit

# 3. Zero ESLint errors on changed files
npx eslint src/path/to/changed/files

# 4. No regressions — existing tests still pass
npm test -- --changedSince=main
```

#### Step H — PO Behavior Confirmation Report

Agent produces a checklist mapping each PO requirement to test results:

```
PO Requirement Verification:
✅ "Users can create a booking" → booking.service.spec.ts > createBooking > should create with valid input
✅ "Booking sends ICS invite"   → booking.service.spec.ts > createBooking > should send ICS email
✅ "Cancel sends cancellation"  → booking.service.spec.ts > cancelBooking > should send CANCEL ICS
❌ Unresolved: [none]

Breaking Changes: None detected (12 regression tests pass)
Coverage: services 94%, actions 88%, components 76%
```

**A task is NOT complete until every PO requirement has a corresponding passing test.**

### 18.12 Test Utilities (`src/test-utils/`)

Pre-built utilities to eliminate boilerplate in test files:

| File | Exports | Purpose |
|------|---------|---------|
| `factories.ts` | `buildCustomer()`, `buildDomain()`, `buildMailbox()`, `buildSequencer()`, `buildWarmupStrategy()`, `buildVirtualProfile()`, `buildBooking()`, `buildHealthSettings()`, `buildSuccessResult()`, `buildErrorResult()`, `resetFactoryCounter()` | Typed factory functions with sensible defaults. Accept partial overrides. |
| `action-helpers.ts` | `mockSession()`, `mockNoSession()`, `expectActionSuccess()`, `expectActionError()`, `expectFieldErrors()` | Auth mocking and ActionResult assertion helpers. |
| `index.ts` | Re-exports all | Barrel import: `import { buildMailbox, mockSession } from "@/test-utils"` |

#### Usage Example:

```typescript
import { describe, it, expect, beforeEach } from "@jest/globals";
import { buildMailbox, mockSession, expectActionSuccess } from "@/test-utils";

jest.mock("@/lib/auth");
jest.mock("@/services/mailbox.service");

import { createMailboxAction } from "./mailbox.actions";

describe("createMailboxAction", () => {
  beforeEach(() => {
    mockSession("user_1");
  });

  it("should create mailbox and return success", async () => {
    // Arrange
    const mailbox = buildMailbox({ emailAddress: "new@example.com" });
    const mockCreate = require("@/services/mailbox.service").createMailbox;
    mockCreate.mockResolvedValue({ success: true, data: mailbox });

    // Act
    const result = await createMailboxAction(/* ... */);

    // Assert
    expectActionSuccess(result);
  });
});
```

---

*This document is versioned with the project. Update it as architecture evolves.*
