/*
  Warnings:

  - You are about to drop the column `senderUsernameCreated` on the `ColdInfraProvision` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "ColdInfraProvision" DROP COLUMN "senderUsernameCreated";

-- AlterTable
ALTER TABLE "Mailbox" ADD COLUMN     "senderUsernameCreated" BOOLEAN NOT NULL DEFAULT false;
