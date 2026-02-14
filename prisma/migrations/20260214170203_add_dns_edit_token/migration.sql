-- CreateTable
CREATE TABLE "DnsEditToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DnsEditToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DnsEditToken_userId_idx" ON "DnsEditToken"("userId");

-- CreateIndex
CREATE INDEX "DnsEditToken_domainId_idx" ON "DnsEditToken"("domainId");

-- CreateIndex
CREATE UNIQUE INDEX "DnsEditToken_userId_domainId_key" ON "DnsEditToken"("userId", "domainId");

-- AddForeignKey
ALTER TABLE "DnsEditToken" ADD CONSTRAINT "DnsEditToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DnsEditToken" ADD CONSTRAINT "DnsEditToken_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE;
