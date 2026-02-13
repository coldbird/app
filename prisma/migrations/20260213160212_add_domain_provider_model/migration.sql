-- CreateEnum
CREATE TYPE "DomainProviderType" AS ENUM ('GODADDY');

-- CreateEnum
CREATE TYPE "DomainProviderStatus" AS ENUM ('ACTIVE', 'INVALID', 'DISABLED');

-- CreateTable
CREATE TABLE "DomainProvider" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "DomainProviderType" NOT NULL,
    "apiKey" TEXT NOT NULL,
    "apiSecret" TEXT NOT NULL,
    "status" "DomainProviderStatus" NOT NULL DEFAULT 'ACTIVE',
    "lastValidatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DomainProvider_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DomainProvider_userId_idx" ON "DomainProvider"("userId");

-- CreateIndex
CREATE INDEX "DomainProvider_type_idx" ON "DomainProvider"("type");

-- CreateIndex
CREATE INDEX "DomainProvider_status_idx" ON "DomainProvider"("status");

-- CreateIndex
CREATE UNIQUE INDEX "DomainProvider_userId_type_apiKey_key" ON "DomainProvider"("userId", "type", "apiKey");

-- AddForeignKey
ALTER TABLE "DomainProvider" ADD CONSTRAINT "DomainProvider_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
