-- AlterTable
ALTER TABLE "Mailbox" ADD COLUMN     "adminConfirmed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "adminConfirmedAt" TIMESTAMP(3),
ADD COLUMN     "adminNotes" TEXT,
ADD COLUMN     "appPassword" TEXT,
ADD COLUMN     "popHost" TEXT,
ADD COLUMN     "popPassword" TEXT,
ADD COLUMN     "popPort" INTEGER,
ADD COLUMN     "popUsername" TEXT,
ADD COLUMN     "totpSecret" TEXT;
