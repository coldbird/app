-- AlterTable
ALTER TABLE "Mailbox" ADD COLUMN     "warmupCustomTrackingDomain" BOOLEAN,
ADD COLUMN     "warmupDailyLimit" INTEGER,
ADD COLUMN     "warmupDisableSlowRamp" BOOLEAN,
ADD COLUMN     "warmupHasOverrides" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "warmupIncrementPerDay" INTEGER,
ADD COLUMN     "warmupMarkImportant" INTEGER,
ADD COLUMN     "warmupOpenRate" INTEGER,
ADD COLUMN     "warmupReadEmulation" BOOLEAN,
ADD COLUMN     "warmupReplyRate" INTEGER,
ADD COLUMN     "warmupSpamProtection" INTEGER,
ADD COLUMN     "warmupWeekdaysOnly" BOOLEAN;
