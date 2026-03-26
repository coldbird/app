-- CreateTable
CREATE TABLE "SeedEmailMxLookup" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "mxHost" TEXT,
    "provider" TEXT NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SeedEmailMxLookup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SeedEmailMxLookup_email_key" ON "SeedEmailMxLookup"("email");

-- CreateIndex
CREATE INDEX "SeedEmailMxLookup_email_idx" ON "SeedEmailMxLookup"("email");
