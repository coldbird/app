/**
 * Read-only diagnostic for stuck ColdInfraProvision records.
 *
 * Run:  npx tsx scripts/diagnose-cold-infra-stuck.ts
 *
 * Prints, for every FAILED or LINKING_DOMAIN-stuck provision:
 *  - domain + customer
 *  - status + failedStep + errorMessage
 *  - createdAt / updatedAt (how stale)
 *  - acsId (to see if shared across rows)
 *  - last 5 stepLog entries with timestamps
 *
 * Then prints a per-error-message histogram so we know whether the 7
 * rows truly share the SAME error or are different failures bucketed
 * together by `failedStep`.
 *
 * Finally checks env vars the LIVE process can see, to compare against
 * what Azure actually receives.
 */
import "dotenv/config";
import { PrismaClient } from "../src/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

type StepLogEntry = {
  step: string;
  status: "ok" | "error" | "pending";
  at: string;
  error?: string;
};

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
});

function fmtAge(d: Date): string {
  const ms = Date.now() - d.getTime();
  const mins = Math.round(ms / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

async function main(): Promise<void> {
  console.log("─── ColdInfraProvision diagnostics ───\n");

  // 1. Per-status counts
  const counts = await prisma.coldInfraProvision.groupBy({
    by: ["status"],
    _count: { _all: true },
  });
  console.log("Per-status counts:");
  for (const c of counts) {
    console.log(`  ${c.status.padEnd(28)} ${c._count._all}`);
  }
  console.log();

  // 2. All FAILED rows (full detail)
  const failed = await prisma.coldInfraProvision.findMany({
    where: { status: "FAILED" },
    include: { domain: { select: { name: true } }, customer: { select: { email: true } } },
    orderBy: { updatedAt: "desc" },
  });

  console.log(`Failed provisions: ${failed.length}\n`);

  // 3. Histogram of failure causes
  const errBuckets = new Map<string, string[]>();
  for (const p of failed) {
    const key = `${p.failedStep ?? "<no-step>"}  ||  ${(p.errorMessage ?? "<no-msg>").slice(0, 120)}`;
    const arr = errBuckets.get(key) ?? [];
    arr.push(p.domain.name);
    errBuckets.set(key, arr);
  }
  console.log("─── Failure histogram (failedStep || errorMessage) ───");
  for (const [k, domains] of [...errBuckets.entries()].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`\n[${domains.length}] ${k}`);
    for (const d of domains) console.log(`     • ${d}`);
  }
  console.log();

  // 4. Per-domain detail with stepLog tail + acsId
  console.log("─── Per-domain detail ───");
  const acsGroups = new Map<string, string[]>();
  for (const p of failed) {
    console.log(`\n• ${p.domain.name}  (customer: ${p.customer.email})`);
    console.log(`  status=${p.status}  failedStep=${p.failedStep ?? "—"}`);
    console.log(`  createdAt=${p.createdAt.toISOString()}  (${fmtAge(p.createdAt)})`);
    console.log(`  updatedAt=${p.updatedAt.toISOString()}  (${fmtAge(p.updatedAt)})`);
    console.log(`  acsId=${p.acsId ?? "—"}`);
    console.log(`  resourceGroup=${p.resourceGroup ?? "—"}`);
    console.log(`  errorMessage=${p.errorMessage ?? "—"}`);
    const log = (p.stepLog as StepLogEntry[] | null) ?? [];
    const tail = log.slice(-5);
    if (tail.length > 0) {
      console.log("  stepLog (last 5):");
      for (const e of tail) {
        console.log(`    [${e.status}] ${e.at}  ${e.step}${e.error ? `\n        err: ${e.error}` : ""}`);
      }
    }
    if (p.acsId) {
      const arr = acsGroups.get(p.acsId) ?? [];
      arr.push(p.domain.name);
      acsGroups.set(p.acsId, arr);
    }
  }
  console.log();

  // 5. ACS-instance sharing — is the same RBAC scope used across all failures?
  console.log("─── ACS instance sharing across failures ───");
  for (const [acs, domains] of acsGroups) {
    console.log(`\n[${domains.length}] ${acs}`);
    for (const d of domains) console.log(`     • ${d}`);
  }
  console.log();

  // 6. Look for COMPLETED domains on the SAME acsId — confirms RBAC has worked
  //    on this scope at least once.
  for (const acs of acsGroups.keys()) {
    const completedOnSameAcs = await prisma.coldInfraProvision.findMany({
      where: { acsId: acs, status: "COMPLETED" },
      include: { domain: { select: { name: true } } },
    });
    console.log(`\nCOMPLETED on ${acs}: ${completedOnSameAcs.length}`);
    for (const c of completedOnSameAcs) console.log(`     • ${c.domain.name}`);
  }
  console.log();

  // 7. Env-var snapshot for THIS process — to compare with what Azure receives
  console.log("─── Live env-var snapshot (this process) ───");
  const keys = [
    "AZURE_SMTP_ENTRA_OBJECT_ID",
    "AZURE_SMTP_ROLE_DEFINITION_ID",
    "AZURE_SUBSCRIPTION_ID",
    "AZURE_TENANT_ID",
    "AZURE_CLIENT_ID",
    "AZURE_SP_OBJECT_ID",
    "AZURE_SMTP_ENTRA_APP_ID",
  ] as const;
  for (const k of keys) {
    const v = process.env[k];
    if (!v) console.log(`  ${k.padEnd(32)} <MISSING>`);
    else console.log(`  ${k.padEnd(32)} ${v.length >= 32 ? `${v.slice(0, 8)}…${v.slice(-4)} (len=${v.length})` : v}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
