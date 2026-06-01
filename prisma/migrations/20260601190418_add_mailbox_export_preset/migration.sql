-- CreateTable
CREATE TABLE "MailboxExportPreset" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "config" JSONB NOT NULL,
    "includeSystemMailboxes" BOOLEAN NOT NULL DEFAULT false,
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "MailboxExportPreset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MailboxExportPreset_userId_idx" ON "MailboxExportPreset"("userId");

-- CreateIndex
CREATE INDEX "MailboxExportPreset_deletedAt_idx" ON "MailboxExportPreset"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "MailboxExportPreset_userId_name_key" ON "MailboxExportPreset"("userId", "name");

-- AddForeignKey
ALTER TABLE "MailboxExportPreset" ADD CONSTRAINT "MailboxExportPreset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
