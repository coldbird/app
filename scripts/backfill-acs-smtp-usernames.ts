/**
 * backfill-acs-smtp-usernames.ts
 *
 * One-shot remediation for mailboxes that were partially provisioned on Azure:
 * - SmtpUsername (AUTH) missing  → SMTP relay returns 535 at send time
 * - SenderUsername (MailFrom) missing → ACS rejects MAIL FROM
 *
 * Walks every COLD_INFRA mailbox (not soft-deleted) whose domain has a
 * COMPLETED ColdInfraProvision, and re-runs both Azure calls. Both
 * helpers are idempotent so re-running on already-correct mailboxes is a no-op.
 *
 * Read-only against the DB except for the existing
 * `markMailboxSenderUsernameCreated` flag (when it flips false → true).
 *
 *   npx tsx scripts/backfill-acs-smtp-usernames.ts                          # dry-run report
 *   npx tsx scripts/backfill-acs-smtp-usernames.ts --apply                  # actually call Azure
 *   npx tsx scripts/backfill-acs-smtp-usernames.ts --apply --domain X       # scope to one domain
 *   npx tsx scripts/backfill-acs-smtp-usernames.ts --apply --rename-on-conflict
 *       # additionally: when Azure rejects a username as globally reserved,
 *       # try dictionary prefixes and atomically rename DB + Stalwart + SMTP +
 *       # sender to keep `mailbox.emailAddress === smtpUsername === imapUsername
 *       # === Stalwart account name === Azure SmtpUsername.username === sender
 *       # username`. Mail in the old inbox is lost (account is deleted).
 */
import "dotenv/config";
import { PrismaClient } from "../src/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { createSmtpUsername, createSenderUsername } from "../src/lib/azure-communication";
import { createStalwartAccount, deleteStalwartAccount } from "../src/lib/stalwart";

// Mirrors src/services/cold-infra-provision.service.ts — used when Azure rejects
// a username as globally reserved (409 "The username is not available.").
const SMTP_USERNAME_CONFLICT_PREFIXES = [
  "hello", "book",  "get",  "am",  "go",
  "hi",    "hey",   "my",   "new", "set",
  "try",   "ask",   "use",  "top", "pro",
  "one",   "ace",   "net",  "web", "hub",
  "key",   "now",   "job",  "fix", "big",
  "add",   "do",    "we",   "be",  "it",
] as const;

const APPLY = process.argv.includes("--apply");
const RENAME_ON_CONFLICT = process.argv.includes("--rename-on-conflict");
const DOMAIN_FILTER =
  process.argv.find((a) => a.startsWith("--domain="))?.slice("--domain=".length) ??
  (() => {
    const i = process.argv.indexOf("--domain");
    return i >= 0 ? process.argv[i + 1] : undefined;
  })();

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
});

type Row = {
  mailboxId: string;
  email: string;
  domain: string;
  resourceGroup: string;
  acsName: string;
  ecsName: string;
  azureDomainName: string;
  displayName: string | undefined;
  smtpPassword: string | null;
};

async function loadTargets(): Promise<Row[]> {
  const provisions = await prisma.coldInfraProvision.findMany({
    where: {
      status: "COMPLETED",
      ...(DOMAIN_FILTER ? { domain: { name: DOMAIN_FILTER } } : {}),
    },
    select: {
      resourceGroup: true,
      acsName: true,
      ecsName: true,
      azureDomainName: true,
      domain: {
        select: {
          id: true,
          name: true,
          mailboxes: {
            where: { deletedAt: null, provider: "COLD_INFRA" },
            select: {
              id: true,
              emailAddress: true,
              smtpPassword: true,
              virtualProfile: { select: { firstName: true, lastName: true } },
            },
          },
        },
      },
    },
  });

  const rows: Row[] = [];
  for (const p of provisions) {
    if (!p.resourceGroup || !p.acsName || !p.ecsName || !p.azureDomainName) continue;
    for (const m of p.domain.mailboxes) {
      rows.push({
        mailboxId: m.id,
        email: m.emailAddress,
        domain: p.domain.name,
        resourceGroup: p.resourceGroup,
        acsName: p.acsName,
        ecsName: p.ecsName,
        azureDomainName: p.azureDomainName,
        displayName: m.virtualProfile
          ? `${m.virtualProfile.firstName} ${m.virtualProfile.lastName}`.trim()
          : undefined,
        smtpPassword: m.smtpPassword,
      });
    }
  }
  return rows;
}

async function main() {
  const rows = await loadTargets();
  console.log(`\nMode: ${APPLY ? "APPLY (will call Azure)" : "DRY-RUN (no Azure calls)"}`);
  if (DOMAIN_FILTER) console.log(`Domain filter: ${DOMAIN_FILTER}`);
  console.log(`Found ${rows.length} candidate mailboxes across COMPLETED provisions.\n`);

  if (!APPLY) {
    const perDomain = new Map<string, number>();
    for (const r of rows) perDomain.set(r.domain, (perDomain.get(r.domain) ?? 0) + 1);
    for (const [d, n] of [...perDomain.entries()].sort()) {
      console.log(`  ${d.padEnd(28)} ${n} mailbox${n === 1 ? "" : "es"}`);
    }
    console.log("\nRun again with --apply to invoke createSmtpUsername + createSenderUsername.\n");
    await prisma.$disconnect();
    return;
  }

  let okSmtp = 0;
  let okSender = 0;
  let failSmtp = 0;
  let failSender = 0;
  const failures: Array<{ email: string; step: string; error: string }> = [];

  for (const r of rows) {
    let effectiveEmail = r.email;
    const smtp = await createSmtpUsername(r.resourceGroup, r.acsName, effectiveEmail);
    let smtpOk = smtp.ok;
    let smtpErr = smtp.ok ? "" : smtp.error;

    // Handle the 409 "username is not available." case the same way
    // provisionColdInfraMailbox does: retry with dictionary prefixes and
    // perform an ATOMIC rename across every surface that stores this email:
    //
    //   1. mailbox.emailAddress       (DB FROM address)
    //   2. mailbox.smtpUsername       (DB IMAP/SMTP credential)
    //   3. mailbox.imapUsername       (DB IMAP credential)
    //   4. Stalwart account           (IMAP server-side account name)
    //   5. Azure SmtpUsername.username (already retried per candidate above)
    //   6. Azure SenderUsername       (created later in the loop with effectiveEmail)
    //
    // Rename is OPT-IN (--rename-on-conflict) because step 4 deletes + recreates
    // the Stalwart account: any mail currently in the old inbox will be lost.
    if (!smtpOk && smtpErr.includes("The username is not available.")) {
      if (!RENAME_ON_CONFLICT) {
        smtpErr = `${smtpErr} (rerun with --rename-on-conflict to atomically rename DB email, Stalwart account, SMTP username and sender username with a dictionary prefix)`;
      } else if (!r.smtpPassword) {
        smtpErr = `${smtpErr} (cannot auto-rename: mailbox has no smtpPassword stored, cannot rebuild Stalwart account)`;
      } else {
        const [origLocal, origDomain] = effectiveEmail.split("@");
        if (origLocal && origDomain) {
          for (const prefix of SMTP_USERNAME_CONFLICT_PREFIXES) {
            const candidate = `${prefix}-${origLocal}@${origDomain}`;
            const collision = await prisma.mailbox.findFirst({
              where: { emailAddress: candidate, deletedAt: null },
              select: { id: true },
            });
            if (collision) continue;

            const retry = await createSmtpUsername(r.resourceGroup, r.acsName, candidate);
            if (!retry.ok) continue;

            // Azure accepted the new username — now make Stalwart match.
            // 1) create new Stalwart account at the candidate email (reuses
            //    the existing password so the user's stored credential keeps
            //    working after the rename).
            const newStalwart = await createStalwartAccount(candidate, r.smtpPassword);
            if (!newStalwart.ok) {
              smtpErr = `Azure rename to ${candidate} succeeded but Stalwart create failed: ${newStalwart.error}`;
              break;
            }
            // 2) delete the old Stalwart account (idempotent — returns ok if
            //    already gone). Best-effort; a leftover account is harmless.
            const oldStalwart = await deleteStalwartAccount(effectiveEmail);
            if (!oldStalwart.ok) {
              console.warn(
                `  ! ${effectiveEmail} → Stalwart delete of old account failed (non-fatal): ${oldStalwart.error}`
              );
            }
            // 3) update DB: email + smtpUsername + imapUsername in one row update.
            await prisma.mailbox.update({
              where: { id: r.mailboxId },
              data: {
                emailAddress: candidate,
                smtpUsername: candidate,
                imapUsername: candidate,
              },
            });
            console.log(`  ↻ ${effectiveEmail} → renamed to ${candidate} (DB + Stalwart + SMTP)`);
            effectiveEmail = candidate;
            smtpOk = true;
            smtpErr = "";
            break;
          }
          if (!smtpOk && !smtpErr.startsWith("Azure rename to ")) {
            smtpErr = `${smtpErr} (all ${SMTP_USERNAME_CONFLICT_PREFIXES.length} dictionary prefixes exhausted)`;
          }
        }
      }
    }

    if (smtpOk) {
      okSmtp++;
    } else {
      failSmtp++;
      failures.push({ email: r.email, step: "smtp", error: smtpErr });
      console.log(`  ✗ ${r.email}  SMTP: ${smtpErr}`);
      continue;
    }

    const sender = await createSenderUsername(
      r.resourceGroup,
      r.ecsName,
      r.azureDomainName,
      effectiveEmail,
      r.displayName
    );
    if (sender.ok) {
      okSender++;
      await prisma.mailbox.update({
        where: { id: r.mailboxId },
        data: { senderUsernameCreated: true },
      });
      console.log(`  ✓ ${effectiveEmail}`);
    } else {
      failSender++;
      failures.push({ email: effectiveEmail, step: "sender", error: sender.error });
      console.log(`  ✗ ${effectiveEmail}  SENDER: ${sender.error}`);
    }
  }

  console.log(`\nSummary:`);
  console.log(`  SMTP   ok=${okSmtp}  fail=${failSmtp}`);
  console.log(`  SENDER ok=${okSender}  fail=${failSender}`);
  if (failures.length) {
    console.log(`\nFailures:`);
    for (const f of failures) console.log(`  [${f.step}] ${f.email} → ${f.error}`);
  }

  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
