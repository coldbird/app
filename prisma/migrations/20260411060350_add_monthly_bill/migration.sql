-- CreateTable
CREATE TABLE "MonthlyBill" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "periodDays" INTEGER NOT NULL,
    "currency" TEXT NOT NULL,
    "applyGst" BOOLEAN NOT NULL,
    "gstRate" DECIMAL(5,4) NOT NULL DEFAULT 0.18,
    "gsuiteListedPrice" DECIMAL(10,2) NOT NULL,
    "gsuiteBilledPrice" DECIMAL(10,2) NOT NULL,
    "outlookListedPrice" DECIMAL(10,2) NOT NULL,
    "outlookBilledPrice" DECIMAL(10,2) NOT NULL,
    "smtpListedPrice" DECIMAL(10,2) NOT NULL,
    "smtpBilledPrice" DECIMAL(10,2) NOT NULL,
    "vaEnabled" BOOLEAN NOT NULL,
    "vaCount" INTEGER NOT NULL DEFAULT 0,
    "vaRateType" TEXT NOT NULL DEFAULT 'MONTHLY',
    "vaRate" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "placementEnabled" BOOLEAN NOT NULL,
    "placementRatePerMailbox" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "mailboxCount" INTEGER NOT NULL,
    "lineItems" JSONB NOT NULL,
    "mailboxSubtotal" DECIMAL(10,2) NOT NULL,
    "vaSubtotal" DECIMAL(10,2) NOT NULL,
    "placementSubtotal" DECIMAL(10,2) NOT NULL,
    "subtotal" DECIMAL(10,2) NOT NULL,
    "gstAmount" DECIMAL(10,2) NOT NULL,
    "total" DECIMAL(10,2) NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MonthlyBill_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MonthlyBill_userId_idx" ON "MonthlyBill"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyBill_userId_periodStart_key" ON "MonthlyBill"("userId", "periodStart");

-- AddForeignKey
ALTER TABLE "MonthlyBill" ADD CONSTRAINT "MonthlyBill_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
