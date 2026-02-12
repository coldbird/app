-- AlterTable
ALTER TABLE "Domain" ADD COLUMN "deletedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Domain_deletedAt_idx" ON "Domain"("deletedAt");
