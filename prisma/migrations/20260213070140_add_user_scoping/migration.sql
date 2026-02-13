/*
  Add userId to Customer, Sequencer, and WarmupStrategy for multi-tenancy.
  Step 1: Add columns as nullable
  Step 2: Backfill existing rows with the first User in the system
  Step 3: Make columns NOT NULL
  Step 4: Add indexes and foreign keys
*/

-- Step 1: Add columns as nullable
ALTER TABLE "Customer" ADD COLUMN "userId" TEXT;
ALTER TABLE "Sequencer" ADD COLUMN "userId" TEXT;
ALTER TABLE "WarmupStrategy" ADD COLUMN "userId" TEXT;

-- Step 2: Backfill — assign all existing rows to the first user
UPDATE "Customer" SET "userId" = (SELECT "id" FROM "User" LIMIT 1) WHERE "userId" IS NULL;
UPDATE "Sequencer" SET "userId" = (SELECT "id" FROM "User" LIMIT 1) WHERE "userId" IS NULL;
UPDATE "WarmupStrategy" SET "userId" = (SELECT "id" FROM "User" LIMIT 1) WHERE "userId" IS NULL;

-- Step 3: Make columns NOT NULL
ALTER TABLE "Customer" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "Sequencer" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "WarmupStrategy" ALTER COLUMN "userId" SET NOT NULL;

-- Step 4: Create indexes
CREATE INDEX "Customer_userId_idx" ON "Customer"("userId");
CREATE INDEX "Sequencer_userId_idx" ON "Sequencer"("userId");
CREATE INDEX "WarmupStrategy_userId_idx" ON "WarmupStrategy"("userId");

-- Step 5: Add foreign keys
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Sequencer" ADD CONSTRAINT "Sequencer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WarmupStrategy" ADD CONSTRAINT "WarmupStrategy_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
