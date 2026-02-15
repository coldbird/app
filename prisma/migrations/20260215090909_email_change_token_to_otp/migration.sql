/*
  Warnings:

  - You are about to drop the column `expires` on the `EmailChangeToken` table. All the data in the column will be lost.
  - You are about to drop the column `token` on the `EmailChangeToken` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId,code]` on the table `EmailChangeToken` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `code` to the `EmailChangeToken` table without a default value. This is not possible if the table is not empty.
  - Added the required column `expiresAt` to the `EmailChangeToken` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "EmailChangeToken_token_idx";

-- DropIndex
DROP INDEX "EmailChangeToken_token_key";

-- DropIndex
DROP INDEX "EmailChangeToken_userId_token_key";

-- AlterTable
ALTER TABLE "EmailChangeToken" DROP COLUMN "expires",
DROP COLUMN "token",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "expiresAt" TIMESTAMP(3) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "EmailChangeToken_userId_code_key" ON "EmailChangeToken"("userId", "code");
