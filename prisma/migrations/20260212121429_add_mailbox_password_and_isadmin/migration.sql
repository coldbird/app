-- AlterTable
ALTER TABLE "Mailbox" ADD COLUMN     "isAdmin" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "password" TEXT;
