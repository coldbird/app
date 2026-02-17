-- AlterTable: Remove initialDays, rename initialDailyLimit -> dailyWarmupLimit, remove postInitialDailyLimit

-- Step 1: Rename initialDailyLimit -> dailyWarmupLimit
ALTER TABLE "WarmupStrategy" RENAME COLUMN "initialDailyLimit" TO "dailyWarmupLimit";

-- Step 2: Drop initialDays column
ALTER TABLE "WarmupStrategy" DROP COLUMN "initialDays";

-- Step 3: Drop postInitialDailyLimit column
ALTER TABLE "WarmupStrategy" DROP COLUMN "postInitialDailyLimit";
