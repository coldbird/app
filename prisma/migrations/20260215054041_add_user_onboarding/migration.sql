-- CreateEnum
CREATE TYPE "OnboardingStep" AS ENUM ('PHONE_VERIFICATION', 'WHATSAPP_CONSENT', 'MARKETING_FOCUS', 'BUSINESS_TYPE', 'BIGGEST_PAIN_POINT', 'MAILBOX_COUNT', 'CURRENT_TOOLS', 'TARGET_SECTOR', 'TEAM_SIZE', 'EXPERIENCE_DURATION', 'EXPECTED_REPLY_RATE', 'REFERRAL_SOURCE', 'MONTHLY_BUDGET', 'GOALS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "MarketingFocus" AS ENUM ('B2B', 'B2C', 'BOTH');

-- CreateEnum
CREATE TYPE "BusinessType" AS ENUM ('AGENCY', 'INHOUSE', 'FREELANCER', 'RESELLER');

-- CreateEnum
CREATE TYPE "MailboxCountRange" AS ENUM ('UNDER_10', 'FROM_10_TO_50', 'FROM_50_TO_100', 'FROM_100_TO_500', 'FROM_500_TO_1K', 'OVER_1K');

-- CreateEnum
CREATE TYPE "TeamSize" AS ENUM ('SOLO', 'FROM_2_TO_5', 'FROM_6_TO_15', 'FROM_16_TO_50', 'OVER_50');

-- CreateEnum
CREATE TYPE "ExperienceDuration" AS ENUM ('LESS_THAN_3_MONTHS', 'THREE_TO_6_MONTHS', 'SIX_TO_12_MONTHS', 'ONE_TO_2_YEARS', 'TWO_TO_5_YEARS', 'OVER_5_YEARS');

-- CreateEnum
CREATE TYPE "MonthlyBudget" AS ENUM ('UNDER_50', 'FROM_50_TO_200', 'FROM_200_TO_500', 'FROM_500_TO_2K', 'FROM_2K_TO_5K', 'OVER_5K');

-- CreateTable
CREATE TABLE "UserOnboarding" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "currentStep" "OnboardingStep" NOT NULL DEFAULT 'PHONE_VERIFICATION',
    "phone" TEXT,
    "phoneVerified" BOOLEAN NOT NULL DEFAULT false,
    "phoneOtp" TEXT,
    "phoneOtpExpiresAt" TIMESTAMP(3),
    "whatsappConsent" BOOLEAN NOT NULL DEFAULT false,
    "country" TEXT,
    "state" TEXT,
    "city" TEXT,
    "timezone" TEXT,
    "ip" TEXT,
    "marketingFocus" "MarketingFocus",
    "businessType" "BusinessType",
    "biggestPainPoint" TEXT,
    "otherBiggestPainPoint" TEXT,
    "mailboxCount" "MailboxCountRange",
    "otherMailboxCount" TEXT,
    "currentTools" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "otherCurrentTool" TEXT,
    "targetSectors" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "otherTargetSector" TEXT,
    "teamSize" "TeamSize",
    "otherTeamSize" TEXT,
    "experienceDuration" "ExperienceDuration",
    "otherExperienceDuration" TEXT,
    "expectedReplyRates" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "otherExpectedReplyRate" TEXT,
    "referralSources" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "otherReferralSource" TEXT,
    "monthlyBudget" "MonthlyBudget",
    "otherMonthlyBudget" TEXT,
    "goals" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "otherGoal" TEXT,
    "goalNotes" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserOnboarding_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserOnboarding_userId_key" ON "UserOnboarding"("userId");

-- CreateIndex
CREATE INDEX "UserOnboarding_userId_idx" ON "UserOnboarding"("userId");

-- CreateIndex
CREATE INDEX "UserOnboarding_currentStep_idx" ON "UserOnboarding"("currentStep");

-- AddForeignKey
ALTER TABLE "UserOnboarding" ADD CONSTRAINT "UserOnboarding_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
