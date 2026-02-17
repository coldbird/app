-- DropIndex
DROP INDEX "MailboxDailySummary_mailboxId_date_idx";

-- AlterTable
ALTER TABLE "MailboxDailySummary" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "Mailbox_status_deletedAt_idx" ON "Mailbox"("status", "deletedAt");

-- CreateIndex
CREATE INDEX "Mailbox_isDegraded_status_deletedAt_idx" ON "Mailbox"("isDegraded", "status", "deletedAt");
