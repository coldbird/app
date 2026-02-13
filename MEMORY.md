# MEMORY.md — coldBirds

> Persistent memory across coding sessions. Updated by the agent at the end of significant work. Committed to git for continuity.

---

## Project Summary

coldBirds is a cold email infrastructure management SaaS that handles the full lifecycle:
- **Customers** → **Domains** (Cloudflare DNS) → **Mailboxes** (GSuite/M365/SMTP) → **Virtual Profiles** (personas)
- **Sequencers** (Instantly, Smartlead, PlusVibe, Email Bison) with auto-connect and webhook-based health monitoring
- **Warmup Strategies** configurable per-customer or global, with ramp schedules and spam protection
- **Admin panel** for operational management (mailbox setup, trash/restore, user management)
- Auth via NextAuth v5 with email verification, password reset, and TOTP 2FA support

---

## Architecture Decisions

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-02-12 | Layered architecture: UI → Actions → Services → Repos → DB | Clean separation, testability, SOLID compliance |
| 2026-02-12 | Soft deletes for Domains and Mailboxes | Data recovery, audit trail |
| 2026-02-13 | String fields converted to Prisma enums | Type safety at DB level |
| 2026-02-13 | Sequencer webhook + health monitoring fields added | Real-time mailbox health tracking from providers |
| 2026-02-13 | Warmup strategies model added | Configurable per-customer and global warmup plans |

---

## Completed Features

- [x] Auth system (signup, login, forgot/reset password, email verification)
- [x] Customer CRUD with status management
- [x] Domain onboarding with Cloudflare DNS integration (zone creation, nameserver assignment, SPF/DKIM/DMARC verification)
- [x] Domain soft delete with trash/restore
- [x] Mailbox CRUD (GSuite, Microsoft365, SMTP) with admin setup fields
- [x] Mailbox soft delete with trash/restore
- [x] Virtual profile management with S3 image uploads
- [x] Sequencer management with auto-connect (global + customer-level)
- [x] Warmup strategy configuration (global + per-customer)
- [x] Admin panel with mailbox management, user management, trash views
- [x] Shared component library (PageHeader, EmptyState, ConfirmDeleteDialog, ImageUpload, etc.)
- [x] Shared UI constants for status configs, badge variants, dropdown options

---

## Pending / In Progress

_(Updated each session)_

- [ ] Analytics dashboard (currently ComingSoonGrid placeholder)
- [ ] Settings page (currently ComingSoonGrid placeholder)

---

## Session Log

| Date | Summary |
|------|---------|
| 2026-02-13 | Initial MEMORY.md created. Full codebase review completed. Agent aligned with AGENT.md standards. |

---

## Known Patterns & Gotchas

- Prisma client generated to `src/prisma/` (not default location) — import enums from `@/prisma/enums`
- `prisma.config.ts` exists at root for Prisma config
- Sequencer providers have their own sub-directory: `src/services/sequencer-providers/`
- Domain validation is split: `domain.actions.ts` for CRUD, `domain-validation.actions.ts` for DNS checks, `domain-onboarding.actions.ts` for onboarding flow
- Mail verification uses `imapflow` package for IMAP connectivity checks
- TOTP support via `otpauth` package, QR code scanning via `jsqr`

---

*This file is auto-maintained. Do not remove sections — only append or update.*
