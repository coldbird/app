-- AlterTable
ALTER TABLE "Domain" ADD COLUMN     "degradedMailboxCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "isDegraded" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "totalActiveMailboxCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Mailbox" ADD COLUMN     "degradedAt" TIMESTAMP(3),
ADD COLUMN     "healthScore" DOUBLE PRECISION,
ADD COLUMN     "isDegraded" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastHealthCheck" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "MailboxHealthSnapshot" (
    "id" TEXT NOT NULL,
    "mailboxId" TEXT NOT NULL,
    "healthScore" DOUBLE PRECISION NOT NULL,
    "inboxRate" DOUBLE PRECISION NOT NULL,
    "spamRate" DOUBLE PRECISION NOT NULL,
    "sent" INTEGER NOT NULL,
    "landedInbox" INTEGER NOT NULL,
    "landedSpam" INTEGER NOT NULL,
    "replied" INTEGER NOT NULL,
    "isDegraded" BOOLEAN NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MailboxHealthSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MailboxHealthSnapshot_mailboxId_checkedAt_idx" ON "MailboxHealthSnapshot"("mailboxId", "checkedAt");

-- CreateIndex
CREATE INDEX "MailboxHealthSnapshot_checkedAt_idx" ON "MailboxHealthSnapshot"("checkedAt");

-- AddForeignKey
ALTER TABLE "MailboxHealthSnapshot" ADD CONSTRAINT "MailboxHealthSnapshot_mailboxId_fkey" FOREIGN KEY ("mailboxId") REFERENCES "Mailbox"("id") ON DELETE CASCADE ON UPDATE CASCADE;
