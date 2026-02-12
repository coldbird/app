-- AlterTable
ALTER TABLE "Domain" ADD COLUMN     "assignedNameservers" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "nameserverStatus" TEXT NOT NULL DEFAULT 'PENDING';

-- CreateIndex
CREATE INDEX "Domain_nameserverStatus_idx" ON "Domain"("nameserverStatus");
