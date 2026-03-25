-- AlterTable
ALTER TABLE "Mailbox" ADD COLUMN     "oauthAccessToken" TEXT,
ADD COLUMN     "oauthRefreshToken" TEXT,
ADD COLUMN     "oauthTokenExpiresAt" TIMESTAMP(3);
