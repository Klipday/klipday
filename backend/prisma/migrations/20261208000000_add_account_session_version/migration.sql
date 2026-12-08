-- Session tokens carry this version; incrementing it revokes every session issued before the change.
ALTER TABLE "accounts" ADD COLUMN "session_version" INTEGER NOT NULL DEFAULT 0;
