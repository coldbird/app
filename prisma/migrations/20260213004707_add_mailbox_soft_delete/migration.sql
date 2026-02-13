-- AlterTable
ALTER TABLE "Mailbox" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Mailbox_deletedAt_idx" ON "Mailbox"("deletedAt");
