-- AlterEnum
ALTER TYPE "MailboxStatus" ADD VALUE 'DISCONNECTED';

-- AlterTable
ALTER TABLE "Mailbox" ADD COLUMN     "connectionError" TEXT,
ADD COLUMN     "lastConnectionCheck" TIMESTAMP(3);
