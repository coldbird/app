-- CreateIndex
CREATE INDEX "Mailbox_provider_oauthRefreshToken_idx" ON "Mailbox"("provider", "oauthRefreshToken");

-- CreateIndex
CREATE INDEX "Mailbox_lastConnectionCheck_idx" ON "Mailbox"("lastConnectionCheck");
