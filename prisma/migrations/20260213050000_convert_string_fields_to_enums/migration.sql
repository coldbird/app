-- Convert String status/type fields to proper PostgreSQL enums
-- This migration preserves existing data by casting with USING

-- Step 1: Create all enum types
CREATE TYPE "CustomerStatus" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "DnsStatus" AS ENUM ('PENDING', 'VERIFIED', 'FAILED');
CREATE TYPE "NameserverStatus" AS ENUM ('PENDING', 'NS_ASSIGNED', 'NS_VERIFIED', 'ACTIVE', 'FAILED');
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');
CREATE TYPE "MailboxProvider" AS ENUM ('GSUITE', 'MICROSOFT365', 'SMTP');
CREATE TYPE "MailboxStatus" AS ENUM ('PENDING', 'CREATED', 'ACTIVE', 'WARMING', 'PAUSED', 'DISABLED');
CREATE TYPE "SequencerType" AS ENUM ('INSTANTLY', 'SMARTLEAD', 'PLUSVIBE', 'EMAIL_BISON');
CREATE TYPE "SequencerStatus" AS ENUM ('ACTIVE', 'INVALID', 'DISABLED');
CREATE TYPE "LinkMethod" AS ENUM ('AUTO_GLOBAL', 'AUTO_CUSTOMER', 'MANUAL');
CREATE TYPE "WarmupStatus" AS ENUM ('PENDING', 'WARMING', 'WARMED', 'PAUSED', 'FAILED');
CREATE TYPE "HealthStatus" AS ENUM ('HEALTHY', 'UNHEALTHY', 'CHECKING');

-- Step 2: Alter columns to use enum types with USING cast (preserves data)

-- Customer.status
ALTER TABLE "Customer"
  ALTER COLUMN "status" DROP DEFAULT,
  ALTER COLUMN "status" TYPE "CustomerStatus" USING "status"::"CustomerStatus",
  ALTER COLUMN "status" SET DEFAULT 'ACTIVE';

-- Domain.dnsStatus
ALTER TABLE "Domain"
  ALTER COLUMN "dnsStatus" DROP DEFAULT,
  ALTER COLUMN "dnsStatus" TYPE "DnsStatus" USING "dnsStatus"::"DnsStatus",
  ALTER COLUMN "dnsStatus" SET DEFAULT 'PENDING';

-- Domain.nameserverStatus
ALTER TABLE "Domain"
  ALTER COLUMN "nameserverStatus" DROP DEFAULT,
  ALTER COLUMN "nameserverStatus" TYPE "NameserverStatus" USING "nameserverStatus"::"NameserverStatus",
  ALTER COLUMN "nameserverStatus" SET DEFAULT 'PENDING';

-- VirtualProfile.gender (nullable)
ALTER TABLE "VirtualProfile"
  ALTER COLUMN "gender" TYPE "Gender" USING "gender"::"Gender";

-- Mailbox.provider
ALTER TABLE "Mailbox"
  ALTER COLUMN "provider" TYPE "MailboxProvider" USING "provider"::"MailboxProvider";

-- Mailbox.status
ALTER TABLE "Mailbox"
  ALTER COLUMN "status" DROP DEFAULT,
  ALTER COLUMN "status" TYPE "MailboxStatus" USING "status"::"MailboxStatus",
  ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- Sequencer.type
ALTER TABLE "Sequencer"
  ALTER COLUMN "type" TYPE "SequencerType" USING "type"::"SequencerType";

-- Sequencer.status
ALTER TABLE "Sequencer"
  ALTER COLUMN "status" DROP DEFAULT,
  ALTER COLUMN "status" TYPE "SequencerStatus" USING "status"::"SequencerStatus",
  ALTER COLUMN "status" SET DEFAULT 'ACTIVE';

-- SequencerMailbox.linkMethod
ALTER TABLE "SequencerMailbox"
  ALTER COLUMN "linkMethod" TYPE "LinkMethod" USING "linkMethod"::"LinkMethod";

-- SequencerMailbox.warmupStatus
ALTER TABLE "SequencerMailbox"
  ALTER COLUMN "warmupStatus" DROP DEFAULT,
  ALTER COLUMN "warmupStatus" TYPE "WarmupStatus" USING "warmupStatus"::"WarmupStatus",
  ALTER COLUMN "warmupStatus" SET DEFAULT 'PENDING';

-- SequencerMailbox.healthStatus
ALTER TABLE "SequencerMailbox"
  ALTER COLUMN "healthStatus" DROP DEFAULT,
  ALTER COLUMN "healthStatus" TYPE "HealthStatus" USING "healthStatus"::"HealthStatus",
  ALTER COLUMN "healthStatus" SET DEFAULT 'HEALTHY';
