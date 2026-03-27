/**
 * Backfill SpamTestResult.esp from SeedEmailMxLookup.provider
 * for all existing rows where esp IS NULL.
 *
 * Run with: npx tsx scripts/backfill-spam-esp.ts
 */
import { prisma } from "../src/lib/db";

async function backfill() {
  const updated = await prisma.$executeRawUnsafe(`
    UPDATE "SpamTestResult" sr
    SET "esp" = mx."provider"
    FROM "SeedEmailMxLookup" mx
    WHERE sr."emailAddress" = mx."email"
      AND sr."esp" IS NULL
  `);

  console.log(`Backfilled ${updated} SpamTestResult rows with ESP provider.`);

  // Check remaining NULLs (seed emails not in MX lookup)
  const remaining = await prisma.$queryRawUnsafe<{cnt: bigint}[]>(
    `SELECT COUNT(*) as cnt FROM "SpamTestResult" WHERE "esp" IS NULL`
  );
  console.log(`Remaining NULL esp rows: ${Number(remaining[0].cnt)}`);

  await prisma.$disconnect();
}

backfill().catch((e) => {
  console.error(e);
  process.exit(1);
});
