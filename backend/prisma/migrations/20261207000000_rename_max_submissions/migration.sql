-- The submission limit now applies to the whole campaign across all platforms, not to each platform.
ALTER TABLE "campaigns" RENAME COLUMN "max_submissions_per_platform" TO "max_submissions";
