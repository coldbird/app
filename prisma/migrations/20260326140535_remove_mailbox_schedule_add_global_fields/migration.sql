/*
  Warnings:

  - You are about to drop the `SpamTestMailboxSchedule` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "SpamTestMailboxSchedule" DROP CONSTRAINT "SpamTestMailboxSchedule_configId_fkey";

-- DropForeignKey
ALTER TABLE "SpamTestMailboxSchedule" DROP CONSTRAINT "SpamTestMailboxSchedule_mailboxId_fkey";

-- AlterTable
ALTER TABLE "SpamTestConfig" ADD COLUMN     "enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "testsPerDay" INTEGER NOT NULL DEFAULT 1;

-- DropTable
DROP TABLE "SpamTestMailboxSchedule";
