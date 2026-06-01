-- AlterTable
ALTER TABLE "ColdInfraProvision" ADD COLUMN     "systemMailboxesCreated" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Mailbox" ADD COLUMN     "isSystem" BOOLEAN NOT NULL DEFAULT false;
