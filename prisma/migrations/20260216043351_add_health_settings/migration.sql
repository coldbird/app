-- CreateTable
CREATE TABLE "HealthSettings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "autoSuspend" BOOLEAN NOT NULL DEFAULT false,
    "inboxRateThreshold" DOUBLE PRECISION NOT NULL DEFAULT 0.90,
    "domainDegradationRatio" DOUBLE PRECISION NOT NULL DEFAULT 0.75,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HealthSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HealthSettings_userId_key" ON "HealthSettings"("userId");

-- AddForeignKey
ALTER TABLE "HealthSettings" ADD CONSTRAINT "HealthSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
