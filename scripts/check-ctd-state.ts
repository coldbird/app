import { prisma } from "../src/lib/db";

async function main() {
  const email = process.argv[2] ?? "anil@sankalp-builderrs.online";

  // Find the mailbox
  const mb = await prisma.mailbox.findFirst({
    where: { emailAddress: email },
    include: { domain: true },
  });
  console.log("\n=== MAILBOX ===");
  console.log("id:", mb?.id);
  console.log("email:", mb?.emailAddress);
  console.log("warmupStrategyId:", mb?.warmupStrategyId);
  console.log("domainId:", mb?.domainId);

  if (!mb) {
    console.log("Mailbox not found!");
    await prisma.$disconnect();
    return;
  }

  // Find linked sequencer
  const links = await prisma.sequencerMailbox.findMany({
    where: { mailboxId: mb.id },
    include: { sequencer: true },
  });
  console.log("\n=== SEQUENCER LINKS ===");
  for (const l of links) {
    console.log(`  link=${l.id}, providerAccountId=${l.providerAccountId}, type=${l.sequencer.type}, warmupStatus=${l.warmupStatus}`);
  }

  // Resolve warmup strategy
  console.log("\n=== WARMUP STRATEGY ===");
  if (mb.warmupStrategyId) {
    const strategy = await prisma.warmupStrategy.findUnique({ where: { id: mb.warmupStrategyId } });
    console.log("Source: per-mailbox override");
    console.log("Name:", strategy?.name);
    console.log("warmCustomTrackingDomain:", strategy?.warmCustomTrackingDomain);
  } else {
    console.log("No per-mailbox strategy override");

    // Check customer default
    const domain = await prisma.domain.findUnique({ where: { id: mb.domainId } });
    if (domain?.customerId) {
      const custStrategy = await prisma.warmupStrategy.findFirst({
        where: { customerId: domain.customerId, isDefault: true },
      });
      if (custStrategy) {
        console.log("Source: customer default");
        console.log("Name:", custStrategy.name);
        console.log("warmCustomTrackingDomain:", custStrategy.warmCustomTrackingDomain);
      } else {
        console.log("No customer-level default strategy");
      }
    }

    // Global default
    const globalStrategy = await prisma.warmupStrategy.findFirst({
      where: { isDefault: true, customerId: null },
    });
    if (globalStrategy) {
      console.log("Source: global default");
      console.log("Name:", globalStrategy.name);
      console.log("warmCustomTrackingDomain:", globalStrategy.warmCustomTrackingDomain);
    } else {
      console.log("No global default strategy found");
    }
  }

  // List ALL strategies and their CTD flag
  console.log("\n=== ALL STRATEGIES ===");
  const allStrategies = await prisma.warmupStrategy.findMany({
    orderBy: { createdAt: "desc" },
  });
  for (const s of allStrategies) {
    console.log(`  ${s.name} | isDefault=${s.isDefault} | customerId=${s.customerId ?? "global"} | warmCustomTrackingDomain=${s.warmCustomTrackingDomain}`);
  }

  await prisma.$disconnect();
}

main().catch(console.error);
