-- AlterTable: Add new fields to WarmupStrategy
ALTER TABLE "WarmupStrategy" ADD COLUMN "incrementPerDay" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "WarmupStrategy" ADD COLUMN "disableSlowRamp" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "WarmupStrategy" ADD COLUMN "replyRate" INTEGER NOT NULL DEFAULT 87;

-- Migrate data: convert boolean initialIncreasePerDay to incrementPerDay (true -> 2, false -> 0)
UPDATE "WarmupStrategy" SET "incrementPerDay" = CASE WHEN "initialIncreasePerDay" = true THEN 2 ELSE 0 END;

-- Drop old columns
ALTER TABLE "WarmupStrategy" DROP COLUMN "initialIncreasePerDay";
ALTER TABLE "WarmupStrategy" DROP COLUMN "postInitialIncreasePerDay";
