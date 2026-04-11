-- Add per-component discount fields to MonthlyBill, enabling admin discounts post-generation.
ALTER TABLE "MonthlyBill"
  ADD COLUMN "mailboxDiscount"   DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "vaDiscount"        DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "placementDiscount" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "discountNote"      TEXT;
