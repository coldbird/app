-- AlterTable
ALTER TABLE "WarmupStrategy" ADD COLUMN     "warmupTags" TEXT[] DEFAULT ARRAY['coldbirds_is_a_way']::TEXT[],
ALTER COLUMN "warmCustomTrackingDomain" SET DEFAULT false;
