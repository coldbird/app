-- AlterTable
ALTER TABLE "BillingProfile" ADD COLUMN     "currency" TEXT NOT NULL DEFAULT 'USD',
ADD COLUMN     "gstNumber" TEXT,
ADD COLUMN     "gstStateCode" TEXT,
ALTER COLUMN "billingStartDate" SET DEFAULT CURRENT_TIMESTAMP;
