-- CreateEnum
CREATE TYPE "content_format" AS ENUM ('CLIPPING', 'UGC');

-- CreateEnum
CREATE TYPE "reward_model" AS ENUM ('CPM', 'PER_VIDEO');

-- AlterTable
ALTER TABLE "campaigns" ADD COLUMN     "content_format" "content_format" NOT NULL DEFAULT 'CLIPPING',
ADD COLUMN     "rate_per_video" DECIMAL(12,2),
ADD COLUMN     "reward_model" "reward_model" NOT NULL DEFAULT 'CPM';

-- Clipping campaigns are always paid per view; only UGC campaigns may pay a fixed price per video.
-- Prisma does not model CHECK constraints, so this lives only in SQL and causes no schema drift.
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_clipping_uses_cpm_check"
CHECK ("content_format" = 'UGC' OR "reward_model" = 'CPM');
