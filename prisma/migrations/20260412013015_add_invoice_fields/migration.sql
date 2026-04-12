-- AlterTable: add invoice fields to MonthlyBill
ALTER TABLE "MonthlyBill" ADD COLUMN "invoiceNumber" TEXT UNIQUE;
ALTER TABLE "MonthlyBill" ADD COLUMN "invoicePath" TEXT;
ALTER TABLE "MonthlyBill" ADD COLUMN "invoiceGeneratedAt" TIMESTAMP(3);

-- CreateTable: InvoiceSequence for sequential invoice numbers
CREATE TABLE "InvoiceSequence" (
    "month" TEXT NOT NULL,
    "lastSeq" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "InvoiceSequence_pkey" PRIMARY KEY ("month")
);
