-- AlterEnum
ALTER TYPE "MailboxProvider" ADD VALUE 'COLD_INFRA';

-- AlterTable
ALTER TABLE "BillingProfile" ADD COLUMN     "coldinfraBilledPrice" DECIMAL(10,2) NOT NULL DEFAULT 1.50,
ADD COLUMN     "coldinfraListedPrice" DECIMAL(10,2) NOT NULL DEFAULT 1.50;

-- AlterTable
ALTER TABLE "MonthlyBill" ADD COLUMN     "coldinfraBilledPrice" DECIMAL(10,2) NOT NULL DEFAULT 1.50,
ADD COLUMN     "coldinfraListedPrice" DECIMAL(10,2) NOT NULL DEFAULT 1.50;
