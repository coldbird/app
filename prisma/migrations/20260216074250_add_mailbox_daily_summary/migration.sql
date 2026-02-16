-- CreateTable
CREATE TABLE "MailboxDailySummary" (
    "id" TEXT NOT NULL,
    "mailboxId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "sent" INTEGER NOT NULL DEFAULT 0,
    "landedInbox" INTEGER NOT NULL DEFAULT 0,
    "landedSpam" INTEGER NOT NULL DEFAULT 0,
    "replied" INTEGER NOT NULL DEFAULT 0,
    "inboxRate" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "spamRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "healthScore" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "isDegraded" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MailboxDailySummary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MailboxDailySummary_mailboxId_date_idx" ON "MailboxDailySummary"("mailboxId", "date");

-- CreateIndex
CREATE INDEX "MailboxDailySummary_date_idx" ON "MailboxDailySummary"("date");

-- CreateIndex
CREATE UNIQUE INDEX "MailboxDailySummary_mailboxId_date_key" ON "MailboxDailySummary"("mailboxId", "date");

-- AddForeignKey
ALTER TABLE "MailboxDailySummary" ADD CONSTRAINT "MailboxDailySummary_mailboxId_fkey" FOREIGN KEY ("mailboxId") REFERENCES "Mailbox"("id") ON DELETE CASCADE ON UPDATE CASCADE;
