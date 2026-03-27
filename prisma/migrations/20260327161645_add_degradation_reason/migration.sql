-- AlterTable
ALTER TABLE "Mailbox" ADD COLUMN     "degradationReason" TEXT;

-- AlterTable
ALTER TABLE "MailboxHealthSnapshot" ADD COLUMN     "degradationReason" TEXT;
