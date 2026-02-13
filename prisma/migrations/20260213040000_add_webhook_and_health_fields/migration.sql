-- AlterTable: Add webhookId to Sequencer
ALTER TABLE "Sequencer" ADD COLUMN "webhookId" TEXT;

-- AlterTable: Add health tracking fields to SequencerMailbox
ALTER TABLE "SequencerMailbox" ADD COLUMN "healthStatus" TEXT NOT NULL DEFAULT 'HEALTHY';
ALTER TABLE "SequencerMailbox" ADD COLUMN "healthReason" TEXT;
ALTER TABLE "SequencerMailbox" ADD COLUMN "healthCheckedAt" TIMESTAMP(3);
