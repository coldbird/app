-- CreateTable
CREATE TABLE "BillingProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "addressLine1" TEXT NOT NULL,
    "addressLine2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT,
    "country" TEXT NOT NULL,
    "postalCode" TEXT,
    "applyGst" BOOLEAN NOT NULL DEFAULT false,
    "billingStartDate" TIMESTAMP(3) NOT NULL,
    "gsuiteListedPrice" DECIMAL(10,2) NOT NULL,
    "gsuiteBilledPrice" DECIMAL(10,2) NOT NULL,
    "outlookListedPrice" DECIMAL(10,2) NOT NULL,
    "outlookBilledPrice" DECIMAL(10,2) NOT NULL,
    "smtpListedPrice" DECIMAL(10,2) NOT NULL,
    "smtpBilledPrice" DECIMAL(10,2) NOT NULL,
    "vaEnabled" BOOLEAN NOT NULL DEFAULT false,
    "vaCount" INTEGER NOT NULL DEFAULT 1,
    "vaRateType" TEXT NOT NULL DEFAULT 'MONTHLY',
    "vaRate" DECIMAL(10,2) NOT NULL DEFAULT 750.00,
    "placementTestingEnabled" BOOLEAN NOT NULL DEFAULT false,
    "placementTestingRatePerMailbox" DECIMAL(10,2) NOT NULL DEFAULT 0.50,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BillingProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BillingProfile_userId_key" ON "BillingProfile"("userId");

-- CreateIndex
CREATE INDEX "BillingProfile_userId_idx" ON "BillingProfile"("userId");

-- AddForeignKey
ALTER TABLE "BillingProfile" ADD CONSTRAINT "BillingProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
