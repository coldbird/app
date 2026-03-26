import { prisma } from "@/lib/db";

export interface SeedEmailMxRow {
  readonly id: string;
  readonly email: string;
  readonly domain: string;
  readonly mxHost: string | null;
  readonly provider: string;
  readonly checkedAt: Date;
  readonly updatedAt: Date;
}

export async function upsertSeedEmailMx(
  email: string,
  domain: string,
  mxHost: string | null,
  provider: string,
): Promise<SeedEmailMxRow> {
  return prisma.seedEmailMxLookup.upsert({
    where: { email },
    create: { email, domain, mxHost, provider, checkedAt: new Date() },
    update: { domain, mxHost, provider, checkedAt: new Date() },
  });
}

export async function findSeedEmailMxByEmails(emails: readonly string[]): Promise<SeedEmailMxRow[]> {
  if (emails.length === 0) return [];
  return prisma.seedEmailMxLookup.findMany({
    where: { email: { in: [...emails] } },
  });
}
