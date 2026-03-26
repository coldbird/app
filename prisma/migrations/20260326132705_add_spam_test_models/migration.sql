-- CreateEnum
CREATE TYPE "SpamTestStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "SpamPlacement" AS ENUM ('INBOX', 'SPAM', 'PROMOTIONS', 'SOCIAL', 'UPDATES', 'OTHER');

-- CreateTable
CREATE TABLE "SpamTestConfig" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fromName" TEXT NOT NULL,
    "subjectLine" TEXT NOT NULL,
    "bodyHtml" TEXT NOT NULL,
    "attachments" JSONB NOT NULL DEFAULT '[]',
    "seedEmails" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpamTestConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpamTestMailboxSchedule" (
    "id" TEXT NOT NULL,
    "configId" TEXT NOT NULL,
    "mailboxId" TEXT NOT NULL,
    "testsPerDay" INTEGER NOT NULL DEFAULT 1,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpamTestMailboxSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpamTest" (
    "id" TEXT NOT NULL,
    "configId" TEXT NOT NULL,
    "mailboxId" TEXT NOT NULL,
    "status" "SpamTestStatus" NOT NULL DEFAULT 'PENDING',
    "scheduledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "runAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "error" TEXT,
    "inboxCount" INTEGER NOT NULL DEFAULT 0,
    "spamCount" INTEGER NOT NULL DEFAULT 0,
    "promotionsCount" INTEGER NOT NULL DEFAULT 0,
    "socialCount" INTEGER NOT NULL DEFAULT 0,
    "updatesCount" INTEGER NOT NULL DEFAULT 0,
    "otherCount" INTEGER NOT NULL DEFAULT 0,
    "totalCount" INTEGER NOT NULL DEFAULT 0,
    "inboxRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpamTest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpamTestResult" (
    "id" TEXT NOT NULL,
    "spamTestId" TEXT NOT NULL,
    "emailAddress" TEXT NOT NULL,
    "fromName" TEXT NOT NULL,
    "fromAddress" TEXT NOT NULL,
    "subjectLine" TEXT NOT NULL,
    "labels" TEXT NOT NULL,
    "placement" "SpamPlacement" NOT NULL,
    "esp" TEXT,
    "utcDate" TIMESTAMP(3) NOT NULL,
    "color" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpamTestResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SpamTestConfig_userId_key" ON "SpamTestConfig"("userId");

-- CreateIndex
CREATE INDEX "SpamTestConfig_userId_idx" ON "SpamTestConfig"("userId");

-- CreateIndex
CREATE INDEX "SpamTestMailboxSchedule_configId_idx" ON "SpamTestMailboxSchedule"("configId");

-- CreateIndex
CREATE INDEX "SpamTestMailboxSchedule_mailboxId_idx" ON "SpamTestMailboxSchedule"("mailboxId");

-- CreateIndex
CREATE UNIQUE INDEX "SpamTestMailboxSchedule_configId_mailboxId_key" ON "SpamTestMailboxSchedule"("configId", "mailboxId");

-- CreateIndex
CREATE INDEX "SpamTest_configId_idx" ON "SpamTest"("configId");

-- CreateIndex
CREATE INDEX "SpamTest_mailboxId_idx" ON "SpamTest"("mailboxId");

-- CreateIndex
CREATE INDEX "SpamTest_status_idx" ON "SpamTest"("status");

-- CreateIndex
CREATE INDEX "SpamTest_scheduledAt_idx" ON "SpamTest"("scheduledAt");

-- CreateIndex
CREATE INDEX "SpamTest_mailboxId_scheduledAt_idx" ON "SpamTest"("mailboxId", "scheduledAt");

-- CreateIndex
CREATE INDEX "SpamTestResult_spamTestId_idx" ON "SpamTestResult"("spamTestId");

-- CreateIndex
CREATE INDEX "SpamTestResult_placement_idx" ON "SpamTestResult"("placement");

-- AddForeignKey
ALTER TABLE "SpamTestConfig" ADD CONSTRAINT "SpamTestConfig_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpamTestMailboxSchedule" ADD CONSTRAINT "SpamTestMailboxSchedule_configId_fkey" FOREIGN KEY ("configId") REFERENCES "SpamTestConfig"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpamTestMailboxSchedule" ADD CONSTRAINT "SpamTestMailboxSchedule_mailboxId_fkey" FOREIGN KEY ("mailboxId") REFERENCES "Mailbox"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpamTest" ADD CONSTRAINT "SpamTest_configId_fkey" FOREIGN KEY ("configId") REFERENCES "SpamTestConfig"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpamTest" ADD CONSTRAINT "SpamTest_mailboxId_fkey" FOREIGN KEY ("mailboxId") REFERENCES "Mailbox"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpamTestResult" ADD CONSTRAINT "SpamTestResult_spamTestId_fkey" FOREIGN KEY ("spamTestId") REFERENCES "SpamTest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
