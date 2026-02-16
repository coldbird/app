-- AlterTable
ALTER TABLE "MailboxDailySummary" ADD COLUMN     "accountStatus" TEXT,
ADD COLUMN     "dailyLimit" INTEGER,
ADD COLUMN     "warmupScore" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "MailboxHealthSnapshot" ADD COLUMN     "accountStatus" TEXT,
ADD COLUMN     "dailyLimit" INTEGER,
ADD COLUMN     "warmupScore" DOUBLE PRECISION;
