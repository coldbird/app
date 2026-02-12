-- CreateTable
CREATE TABLE "Sequencer" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "apiKey" TEXT NOT NULL,
    "isGlobal" BOOLEAN NOT NULL DEFAULT false,
    "customerId" TEXT,
    "defaultDomain" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "lastValidatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sequencer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SequencerMailbox" (
    "id" TEXT NOT NULL,
    "sequencerId" TEXT NOT NULL,
    "mailboxId" TEXT NOT NULL,
    "linkMethod" TEXT NOT NULL,
    "providerAccountId" TEXT,
    "warmupStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "warmupStartedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SequencerMailbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WarmupStrategy" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "customerId" TEXT,
    "initialDays" INTEGER NOT NULL DEFAULT 28,
    "initialDailyLimit" INTEGER NOT NULL DEFAULT 20,
    "initialIncreasePerDay" BOOLEAN NOT NULL DEFAULT false,
    "postInitialDailyLimit" INTEGER NOT NULL DEFAULT 30,
    "postInitialIncreasePerDay" BOOLEAN NOT NULL DEFAULT true,
    "weekdaysOnly" BOOLEAN NOT NULL DEFAULT false,
    "readEmulation" BOOLEAN NOT NULL DEFAULT true,
    "warmCustomTrackingDomain" BOOLEAN NOT NULL DEFAULT true,
    "openRate" INTEGER NOT NULL DEFAULT 87,
    "spamProtection" INTEGER NOT NULL DEFAULT 100,
    "markImportant" INTEGER NOT NULL DEFAULT 36,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WarmupStrategy_pkey" PRIMARY KEY ("id")
);

-- AlterTable: Drop instantlyLinked, add warmupStrategyId
ALTER TABLE "Mailbox" DROP COLUMN "instantlyLinked",
ADD COLUMN     "warmupStrategyId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Sequencer_type_apiKey_key" ON "Sequencer"("type", "apiKey");

-- CreateIndex
CREATE INDEX "Sequencer_isGlobal_idx" ON "Sequencer"("isGlobal");

-- CreateIndex
CREATE INDEX "Sequencer_customerId_idx" ON "Sequencer"("customerId");

-- CreateIndex
CREATE INDEX "Sequencer_type_idx" ON "Sequencer"("type");

-- CreateIndex
CREATE INDEX "Sequencer_status_idx" ON "Sequencer"("status");

-- CreateIndex
CREATE UNIQUE INDEX "SequencerMailbox_sequencerId_mailboxId_key" ON "SequencerMailbox"("sequencerId", "mailboxId");

-- CreateIndex
CREATE INDEX "SequencerMailbox_sequencerId_idx" ON "SequencerMailbox"("sequencerId");

-- CreateIndex
CREATE INDEX "SequencerMailbox_mailboxId_idx" ON "SequencerMailbox"("mailboxId");

-- CreateIndex
CREATE INDEX "SequencerMailbox_warmupStatus_idx" ON "SequencerMailbox"("warmupStatus");

-- CreateIndex
CREATE INDEX "WarmupStrategy_customerId_idx" ON "WarmupStrategy"("customerId");

-- CreateIndex
CREATE INDEX "WarmupStrategy_isDefault_idx" ON "WarmupStrategy"("isDefault");

-- CreateIndex
CREATE INDEX "Mailbox_warmupStrategyId_idx" ON "Mailbox"("warmupStrategyId");

-- AddForeignKey
ALTER TABLE "Mailbox" ADD CONSTRAINT "Mailbox_warmupStrategyId_fkey" FOREIGN KEY ("warmupStrategyId") REFERENCES "WarmupStrategy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sequencer" ADD CONSTRAINT "Sequencer_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SequencerMailbox" ADD CONSTRAINT "SequencerMailbox_sequencerId_fkey" FOREIGN KEY ("sequencerId") REFERENCES "Sequencer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SequencerMailbox" ADD CONSTRAINT "SequencerMailbox_mailboxId_fkey" FOREIGN KEY ("mailboxId") REFERENCES "Mailbox"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupStrategy" ADD CONSTRAINT "WarmupStrategy_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
