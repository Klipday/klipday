-- CreateEnum
CREATE TYPE "role" AS ENUM ('BRAND', 'CREATOR', 'ADMIN');

-- CreateEnum
CREATE TYPE "status" AS ENUM ('ACTIVE', 'DELETED');

-- CreateEnum
CREATE TYPE "industry" AS ENUM ('E-Commerce', 'Food & Beverage', 'Fashion & Beauty', 'Technology', 'Finance', 'Health & Wellness', 'Entertainment', 'Education', 'Travel & Hospitality', 'Other');

-- CreateEnum
CREATE TYPE "platform" AS ENUM ('TIKTOK', 'INSTAGRAM', 'YOUTUBE');

-- CreateEnum
CREATE TYPE "campaign_status" AS ENUM ('DRAFT', 'AWAITING_PAYMENT', 'IN_REVIEW', 'REVISION', 'REJECTED', 'ACTIVE', 'FINISHED');

-- CreateEnum
CREATE TYPE "submission_status" AS ENUM ('JOINED', 'PENDING_REVIEW', 'REVISION_REQUESTED', 'REJECTED', 'APPROVED', 'POSTED', 'VERIFIED');

-- CreateEnum
CREATE TYPE "payment_status" AS ENUM ('PENDING', 'SUBMITTED', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "payout_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "payout_account_type" AS ENUM ('BANK_TRANSFER', 'E_WALLET');

-- CreateEnum
CREATE TYPE "verification_status" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "wallet_transaction_type" AS ENUM ('CAMPAIGN_EARNING', 'WITHDRAWAL', 'BRAND_DEPOSIT', 'CAMPAIGN_PAYMENT', 'CAMPAIGN_REFUND');

-- CreateEnum
CREATE TYPE "material_type" AS ENUM ('VIDEO', 'IMAGE', 'DOCUMENT', 'LINK');

-- CreateEnum
CREATE TYPE "campaign_type" AS ENUM ('PRODUCT', 'SERVICE', 'CONTENT');

-- CreateEnum
CREATE TYPE "category" AS ENUM ('Beauty & Skincare', 'Fashion & Style', 'Food & Beverage', 'Health & Fitness', 'Technology & Gadgets', 'Lifestyle', 'Gaming', 'Travel', 'Entertainment', 'Other');

-- CreateEnum
CREATE TYPE "cron_sync_status" AS ENUM ('RUNNING', 'SUCCESS', 'PARTIAL_FAILURE', 'FAILED');

-- CreateEnum
CREATE TYPE "cron_trigger_source" AS ENUM ('SCHEDULED', 'MANUAL_ADMIN');

-- CreateEnum
CREATE TYPE "notification_type" AS ENUM ('SUBMISSION_APPROVED', 'SUBMISSION_REVISION_REQUESTED', 'SUBMISSION_REJECTED', 'WITHDRAWAL_APPROVED', 'WITHDRAWAL_REJECTED', 'KYC_VERIFIED', 'KYC_REJECTED', 'SUBMISSION_RECEIVED', 'CAMPAIGN_APPROVED', 'CAMPAIGN_REVISION_REQUESTED', 'CAMPAIGN_REJECTED', 'TOPUP_APPROVED', 'TOPUP_REJECTED', 'CAMPAIGN_BUDGET_EXHAUSTED', 'ADMIN_NEW_CAMPAIGN', 'ADMIN_NEW_TOPUP', 'ADMIN_NEW_WITHDRAWAL', 'ADMIN_NEW_KYC', 'SYSTEM_ANNOUNCEMENT');

-- CreateEnum
CREATE TYPE "notification_category" AS ENUM ('CAMPAIGN', 'SUBMISSION', 'FINANCE', 'ACCOUNT', 'SYSTEM');

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "role" NOT NULL,
    "is_email_verified" BOOLEAN NOT NULL DEFAULT false,
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brands" (
    "id" TEXT NOT NULL,
    "company_name" TEXT NOT NULL,
    "phone_number" TEXT,
    "industry" "industry",
    "logo_url" TEXT,
    "location" TEXT,
    "website" TEXT,
    "description" TEXT,
    "instagram_handle" TEXT,
    "tiktok_handle" TEXT,
    "x_handle" TEXT,
    "threads_handle" TEXT,
    "youtube_channel" TEXT,
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "account_id" TEXT NOT NULL,

    CONSTRAINT "brands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creators" (
    "id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "avatar_url" TEXT,
    "date_of_birth" DATE,
    "phone_number" TEXT,
    "location" TEXT,
    "bio" TEXT,
    "content_categories" "category"[] DEFAULT ARRAY[]::"category"[],
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "account_id" TEXT NOT NULL,

    CONSTRAINT "creators_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admins" (
    "id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "account_id" TEXT NOT NULL,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaigns" (
    "id" TEXT NOT NULL,
    "title" TEXT,
    "description" TEXT,
    "campaign_type" "campaign_type" NOT NULL DEFAULT 'PRODUCT',
    "category" "category" NOT NULL DEFAULT 'Other',
    "thumbnail_url" TEXT,
    "platforms" "platform"[] DEFAULT ARRAY['TIKTOK']::"platform"[],
    "max_submissions_per_platform" INTEGER DEFAULT 1,
    "main_media_url" TEXT,
    "cpm" DECIMAL(12,2),
    "min_views" INTEGER,
    "max_views" INTEGER,
    "budget" DECIMAL(15,2),
    "start_date" TIMESTAMP(3),
    "end_date" TIMESTAMP(3),
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "campaign_status" "campaign_status" NOT NULL DEFAULT 'DRAFT',
    "admin_note" TEXT,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "featured_banner_url" TEXT,
    "featured_order" INTEGER,
    "featured_until" TIMESTAMP(3),
    "last_metrics_synced_at" TIMESTAMP(3),
    "final_snapshot_synced_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "brand_id" TEXT NOT NULL,

    CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaign_briefs" (
    "id" TEXT NOT NULL,
    "purpose" TEXT,
    "key_message" TEXT,
    "narration" TEXT,
    "impression" TEXT,
    "call_to_action" TEXT,
    "required_caption" TEXT,
    "hashtags" TEXT[],
    "mention_tags" TEXT[],
    "dos" TEXT[],
    "donts" TEXT[],
    "guidelines" TEXT,
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "campaign_id" TEXT NOT NULL,

    CONSTRAINT "campaign_briefs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaign_materials" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "material_type" NOT NULL,
    "url" TEXT NOT NULL,
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "campaign_id" TEXT NOT NULL,

    CONSTRAINT "campaign_materials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submissions" (
    "id" TEXT NOT NULL,
    "platform" "platform" NOT NULL DEFAULT 'TIKTOK',
    "external_video_id" TEXT,
    "draft_video_url" TEXT,
    "live_video_url" TEXT,
    "thumbnail_url" TEXT,
    "video_caption" TEXT,
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "submission_status" "submission_status" NOT NULL DEFAULT 'JOINED',
    "review_note" TEXT,
    "revision_count" INTEGER NOT NULL DEFAULT 0,
    "verified_views" INTEGER NOT NULL DEFAULT 0,
    "earnings" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "submitted_at" TIMESTAMP(3),
    "last_metrics_synced_at" TIMESTAMP(3),
    "sync_failure_streak" INTEGER NOT NULL DEFAULT 0,
    "last_sync_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "social_account_id" TEXT,

    CONSTRAINT "submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_social_accounts" (
    "id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "platform" "platform" NOT NULL DEFAULT 'TIKTOK',
    "username" TEXT NOT NULL,
    "platform_user_id" TEXT,
    "avatar_url" TEXT,
    "followers_count" INTEGER NOT NULL DEFAULT 0,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "verification_code" TEXT,
    "verification_expires_at" TIMESTAMP(3),
    "verified_at" TIMESTAMP(3),
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_social_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "social_verification_codes" (
    "id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "platform" "platform" NOT NULL DEFAULT 'TIKTOK',
    "username" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "social_verification_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "error_logs" (
    "id" TEXT NOT NULL,
    "function_name" TEXT,
    "status_code" INTEGER,
    "message" TEXT NOT NULL,
    "stack_trace" TEXT,
    "endpoint" TEXT,
    "account_id" TEXT,
    "metadata" JSONB,
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "error_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallets" (
    "id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "balance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "account_provider" TEXT,
    "account_number" TEXT,
    "account_holder_name" TEXT,
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_transactions" (
    "id" TEXT NOT NULL,
    "reference_code" TEXT,
    "wallet_id" TEXT NOT NULL,
    "type" "wallet_transaction_type" NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "balance_before" DECIMAL(15,2) NOT NULL,
    "balance_after" DECIMAL(15,2) NOT NULL,
    "description" TEXT NOT NULL,
    "transaction_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "campaign_id" TEXT,
    "submission_id" TEXT,
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payout_requests" (
    "id" TEXT NOT NULL,
    "reference_code" TEXT NOT NULL,
    "wallet_id" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "account_provider" TEXT NOT NULL,
    "account_number" TEXT NOT NULL,
    "account_holder_name" TEXT NOT NULL,
    "payout_account_id" TEXT,
    "payout_status" "payout_status" NOT NULL DEFAULT 'PENDING',
    "rejection_reason" TEXT,
    "transfer_proof_url" TEXT,
    "admin_note" TEXT,
    "cancellation_requested_at" TIMESTAMP(3),
    "cancellation_reason" TEXT,
    "processed_by_admin_id" TEXT,
    "processed_at" TIMESTAMP(3),
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payout_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brand_payout_accounts" (
    "id" TEXT NOT NULL,
    "wallet_id" TEXT NOT NULL,
    "brand_id" TEXT,
    "account_type" "payout_account_type" NOT NULL DEFAULT 'BANK_TRANSFER',
    "provider" TEXT NOT NULL,
    "account_number" TEXT NOT NULL,
    "account_holder_name" TEXT NOT NULL,
    "proof_url" TEXT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "verification_status" "verification_status" NOT NULL DEFAULT 'PENDING',
    "rejection_reason" TEXT,
    "verified_at" TIMESTAMP(3),
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "brand_payout_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaign_payments" (
    "id" TEXT NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "unique_code" INTEGER NOT NULL,
    "total_payable" DECIMAL(15,2) NOT NULL,
    "destination_bank" TEXT NOT NULL DEFAULT 'BCA',
    "destination_account" TEXT NOT NULL DEFAULT '1234567890',
    "sender_provider_name" TEXT,
    "sender_account_name" TEXT,
    "transfer_proof_url" TEXT,
    "payment_status" "payment_status" NOT NULL DEFAULT 'PENDING',
    "rejection_reason" TEXT,
    "verified_by_admin_id" TEXT,
    "verified_at" TIMESTAMP(3),
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "campaign_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "top_up_requests" (
    "id" TEXT NOT NULL,
    "reference_code" TEXT NOT NULL,
    "wallet_id" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "unique_code" INTEGER NOT NULL,
    "total_payable" DECIMAL(15,2) NOT NULL,
    "destination_bank" TEXT NOT NULL DEFAULT 'BCA',
    "destination_account" TEXT NOT NULL DEFAULT '1234567890',
    "destination_holder_name" TEXT NOT NULL DEFAULT 'PT Klipday Media Kreasi',
    "sender_bank" TEXT,
    "sender_account_name" TEXT,
    "transfer_proof_url" TEXT,
    "status" "payment_status" NOT NULL DEFAULT 'PENDING',
    "rejection_reason" TEXT,
    "verified_by_admin_id" TEXT,
    "verified_at" TIMESTAMP(3),
    "record_status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "top_up_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cron_job_locks" (
    "lock_key" TEXT NOT NULL,
    "locked_by" TEXT NOT NULL,
    "locked_at" TIMESTAMP(3) NOT NULL,
    "locked_until" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cron_job_locks_pkey" PRIMARY KEY ("lock_key")
);

-- CreateTable
CREATE TABLE "cron_sync_runs" (
    "id" TEXT NOT NULL,
    "trigger_source" "cron_trigger_source" NOT NULL,
    "triggered_by_account_id" TEXT,
    "target_campaign_id" TEXT,
    "cron_status" "cron_sync_status" NOT NULL DEFAULT 'RUNNING',
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),
    "duration_ms" INTEGER,
    "campaigns_evaluated" INTEGER NOT NULL DEFAULT 0,
    "campaigns_synced" INTEGER NOT NULL DEFAULT 0,
    "campaigns_skipped_frozen" INTEGER NOT NULL DEFAULT 0,
    "submissions_scraped" INTEGER NOT NULL DEFAULT 0,
    "submissions_updated" INTEGER NOT NULL DEFAULT 0,
    "submissions_failed" INTEGER NOT NULL DEFAULT 0,
    "total_views_delta" INTEGER NOT NULL DEFAULT 0,
    "total_allocated_delta" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "metadata" JSONB,
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cron_sync_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_verification_codes" (
    "id" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_verification_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_reset_tokens" (
    "id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "type" "notification_type" NOT NULL,
    "category" "notification_category" NOT NULL DEFAULT 'SYSTEM',
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "action_url" TEXT,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMP(3),
    "metadata" JSONB,
    "status" "status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "accounts_email_key" ON "accounts"("email");

-- CreateIndex
CREATE UNIQUE INDEX "brands_account_id_key" ON "brands"("account_id");

-- CreateIndex
CREATE UNIQUE INDEX "creators_account_id_key" ON "creators"("account_id");

-- CreateIndex
CREATE UNIQUE INDEX "admins_account_id_key" ON "admins"("account_id");

-- CreateIndex
CREATE INDEX "campaigns_status_campaign_status_is_featured_idx" ON "campaigns"("status", "campaign_status", "is_featured");

-- CreateIndex
CREATE UNIQUE INDEX "campaign_briefs_campaign_id_key" ON "campaign_briefs"("campaign_id");

-- CreateIndex
CREATE INDEX "submissions_campaign_id_creator_id_platform_status_idx" ON "submissions"("campaign_id", "creator_id", "platform", "status");

-- CreateIndex
CREATE INDEX "submissions_campaign_id_platform_external_video_id_idx" ON "submissions"("campaign_id", "platform", "external_video_id");

-- CreateIndex
CREATE INDEX "creator_social_accounts_creator_id_platform_idx" ON "creator_social_accounts"("creator_id", "platform");

-- CreateIndex
CREATE UNIQUE INDEX "creator_social_accounts_platform_username_key" ON "creator_social_accounts"("platform", "username");

-- CreateIndex
CREATE INDEX "social_verification_codes_platform_username_idx" ON "social_verification_codes"("platform", "username");

-- CreateIndex
CREATE UNIQUE INDEX "social_verification_codes_creator_id_platform_username_key" ON "social_verification_codes"("creator_id", "platform", "username");

-- CreateIndex
CREATE INDEX "error_logs_created_at_idx" ON "error_logs"("created_at" DESC);

-- CreateIndex
CREATE INDEX "error_logs_status_code_idx" ON "error_logs"("status_code");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_account_id_key" ON "wallets"("account_id");

-- CreateIndex
CREATE UNIQUE INDEX "wallet_transactions_reference_code_key" ON "wallet_transactions"("reference_code");

-- CreateIndex
CREATE INDEX "wallet_transactions_wallet_id_transaction_date_idx" ON "wallet_transactions"("wallet_id", "transaction_date" DESC);

-- CreateIndex
CREATE INDEX "wallet_transactions_campaign_id_idx" ON "wallet_transactions"("campaign_id");

-- CreateIndex
CREATE INDEX "wallet_transactions_submission_id_idx" ON "wallet_transactions"("submission_id");

-- CreateIndex
CREATE UNIQUE INDEX "payout_requests_reference_code_key" ON "payout_requests"("reference_code");

-- CreateIndex
CREATE INDEX "payout_requests_payout_status_created_at_idx" ON "payout_requests"("payout_status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "payout_requests_wallet_id_payout_status_created_at_idx" ON "payout_requests"("wallet_id", "payout_status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "payout_requests_payout_account_id_idx" ON "payout_requests"("payout_account_id");

-- CreateIndex
CREATE INDEX "brand_payout_accounts_wallet_id_idx" ON "brand_payout_accounts"("wallet_id");

-- CreateIndex
CREATE INDEX "brand_payout_accounts_brand_id_idx" ON "brand_payout_accounts"("brand_id");

-- CreateIndex
CREATE INDEX "brand_payout_accounts_verification_status_idx" ON "brand_payout_accounts"("verification_status");

-- CreateIndex
CREATE INDEX "campaign_payments_campaign_id_idx" ON "campaign_payments"("campaign_id");

-- CreateIndex
CREATE INDEX "campaign_payments_payment_status_created_at_idx" ON "campaign_payments"("payment_status", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "top_up_requests_reference_code_key" ON "top_up_requests"("reference_code");

-- CreateIndex
CREATE INDEX "top_up_requests_wallet_id_idx" ON "top_up_requests"("wallet_id");

-- CreateIndex
CREATE INDEX "top_up_requests_status_created_at_idx" ON "top_up_requests"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "cron_sync_runs_started_at_idx" ON "cron_sync_runs"("started_at" DESC);

-- CreateIndex
CREATE INDEX "cron_sync_runs_cron_status_started_at_idx" ON "cron_sync_runs"("cron_status", "started_at" DESC);

-- CreateIndex
CREATE INDEX "email_verification_codes_account_id_idx" ON "email_verification_codes"("account_id");

-- CreateIndex
CREATE INDEX "email_verification_codes_expires_at_idx" ON "email_verification_codes"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_tokens_token_hash_key" ON "password_reset_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "password_reset_tokens_account_id_idx" ON "password_reset_tokens"("account_id");

-- CreateIndex
CREATE INDEX "password_reset_tokens_expires_at_idx" ON "password_reset_tokens"("expires_at");

-- CreateIndex
CREATE INDEX "notifications_account_id_is_read_idx" ON "notifications"("account_id", "is_read");

-- CreateIndex
CREATE INDEX "notifications_account_id_created_at_idx" ON "notifications"("account_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "brands" ADD CONSTRAINT "brands_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creators" ADD CONSTRAINT "creators_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admins" ADD CONSTRAINT "admins_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_briefs" ADD CONSTRAINT "campaign_briefs_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_materials" ADD CONSTRAINT "campaign_materials_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creators"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_social_account_id_fkey" FOREIGN KEY ("social_account_id") REFERENCES "creator_social_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_social_accounts" ADD CONSTRAINT "creator_social_accounts_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creators"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social_verification_codes" ADD CONSTRAINT "social_verification_codes_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creators"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_payout_account_id_fkey" FOREIGN KEY ("payout_account_id") REFERENCES "brand_payout_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_processed_by_admin_id_fkey" FOREIGN KEY ("processed_by_admin_id") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brand_payout_accounts" ADD CONSTRAINT "brand_payout_accounts_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brand_payout_accounts" ADD CONSTRAINT "brand_payout_accounts_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_payments" ADD CONSTRAINT "campaign_payments_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_payments" ADD CONSTRAINT "campaign_payments_verified_by_admin_id_fkey" FOREIGN KEY ("verified_by_admin_id") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "top_up_requests" ADD CONSTRAINT "top_up_requests_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "top_up_requests" ADD CONSTRAINT "top_up_requests_verified_by_admin_id_fkey" FOREIGN KEY ("verified_by_admin_id") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_verification_codes" ADD CONSTRAINT "email_verification_codes_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
