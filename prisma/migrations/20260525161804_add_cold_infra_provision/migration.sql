-- CreateEnum
CREATE TYPE "ColdInfraStatus" AS ENUM ('PENDING', 'CREATING_RESOURCE_GROUP', 'CREATING_EMAIL_SERVICE', 'ADDING_DOMAIN', 'VERIFYING_DOMAIN', 'CREATING_ACS', 'LINKING_DOMAIN', 'ASSIGNING_ROLE', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "ColdInfraProvision" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "status" "ColdInfraStatus" NOT NULL DEFAULT 'PENDING',
    "resourceGroup" TEXT,
    "ecsName" TEXT,
    "ecsId" TEXT,
    "acsName" TEXT,
    "acsId" TEXT,
    "azureDomainName" TEXT,
    "azureDomainId" TEXT,
    "verificationRecords" JSONB,
    "stepLog" JSONB,
    "errorMessage" TEXT,
    "failedStep" TEXT,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ColdInfraProvision_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ColdInfraProvision_domainId_key" ON "ColdInfraProvision"("domainId");

-- CreateIndex
CREATE INDEX "ColdInfraProvision_customerId_idx" ON "ColdInfraProvision"("customerId");

-- CreateIndex
CREATE INDEX "ColdInfraProvision_status_idx" ON "ColdInfraProvision"("status");

-- AddForeignKey
ALTER TABLE "ColdInfraProvision" ADD CONSTRAINT "ColdInfraProvision_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ColdInfraProvision" ADD CONSTRAINT "ColdInfraProvision_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;
