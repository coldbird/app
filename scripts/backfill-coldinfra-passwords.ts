/**
 * One-off backfill: for every COLD_INFRA mailbox that has an imapPassword set
 * but a different (or missing) password, copy imapPassword → password so both
 * columns hold the same value.
 *
 * Why: provisioning used to generate a random secret for Stalwart (imapPassword)
 * while leaving mailbox.password untouched or set to whatever the user originally
 * typed. After the fix that makes password the source-of-truth for Stalwart creds,
 * all existing records need to be aligned so the admin panel shows the correct
 * credential in both places.
 *
 * Safe to re-run: no-ops rows where password already equals imapPassword.
 *
 * Usage:
 *   npx tsx scripts/backfill-coldinfra-passwords.ts [--dry-run]
 */

import "dotenv/config";
import { prisma } from "../src/lib/db";

const isDryRun = process.argv.includes("--dry-run");

async function main(): Promise<void> {
  const mailboxes = await prisma.mailbox.findMany({
    where: {
      deletedAt: null,
      provider: "COLD_INFRA",
      imapPassword: { not: null },
    },
    select: {
      id: true,
      emailAddress: true,
      password: true,
      imapPassword: true,
      status: true,
    },
  });

  const toUpdate = mailboxes.filter(
    (m) => m.imapPassword !== null && m.password !== m.imapPassword,
  );

  console.log(`Found ${mailboxes.length} COLD_INFRA mailboxes with an imapPassword.`);
  console.log(`${toUpdate.length} need password synced to imapPassword.`);

  if (toUpdate.length === 0) {
    console.log("Nothing to do.");
    return;
  }

  for (const m of toUpdate) {
    console.log(
      `  [${m.status}] ${m.emailAddress} — password: ${m.password ? `"${m.password.slice(0, 6)}…"` : "null"} → "${(m.imapPassword as string).slice(0, 6)}…"`,
    );
  }

  if (isDryRun) {
    console.log("\n--dry-run: no changes written.");
    return;
  }

  let updated = 0;
  for (const m of toUpdate) {
    await prisma.mailbox.update({
      where: { id: m.id },
      data: { password: m.imapPassword },
    });
    updated++;
  }

  console.log(`\nDone. Updated ${updated} mailbox(es).`);
}

main()
  .catch((err) => {
    console.error("Backfill failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
