# Klipday Launch Audit & Verification Report (`issues.md`)

**Audit Date:** December 2026  
**Scope:** Full-stack audit, remediation of launch-critical security/financial/functional defects, unit testing, and live PostgreSQL 18 end-to-end verification across Brand, Creator, Admin, Wallet, Payments, Submissions, Revisions, CPM Math, FIFO Escrow Allocation, and Settlement workflows.

---

## Executive Launch Readiness Summary

| Verification Gate | Status | Result | Notes |
| --- | --- | --- | --- |
| Backend Typecheck (`npm run typecheck`) | **PASS** | 0 errors | Verified after final edits |
| Backend Build (`npx tsc`) | **PASS** | 0 errors | Emits clean JS into `backend/dist/` |
| Backend Unit Suite (`npm test`) | **PASS** | 12 suites, 587/587 passed | +8 new calculation, settlement concurrency & cron recovery tests |
| Live PostgreSQL 18 E2E Suite | **PASS** | 21/21 assertions passed | Real Express + Prisma + local DB; money conserved `2,000,537 === 2,000,537 Rp` |
| Frontend Typecheck (`npx tsc --noEmit`) | **PASS** | 0 errors | Verified after final edits |
| Frontend Lint (`oxlint`) | **PASS** | 0 errors, 1 warning | Down from 4 warnings; remaining warning in `button.tsx` |
| Frontend Production Build (`npm run build`) | **PASS** | 0 errors (`2.99s`) | Vite v8.2.2 production bundle |

> [!IMPORTANT]
> The schema diff on production Supabase (`submissions.revision_count`) has now been applied directly via non-destructive additive SQL (`ALTER TABLE "submissions" ADD COLUMN IF NOT EXISTS "revision_count" INTEGER NOT NULL DEFAULT 0;`), leaving `-- This is an empty migration.` between production and `prisma/schema.prisma`. See **HIGH-03 / P1** regarding the historical `prisma/migrations` baseline gap before running `prisma migrate deploy` on fresh environments.

---

## Issues Grouped by Severity & Priority

### Critical Severity — P0 (Launch Blockers)

#### [CRIT-01 | P0] Stored XSS via Unvalidated URL Protocols & Unsanitized React Links — **Fixed**
- **Area:** Security / Input Validation / React Rendering
- **Locations:**
  - Backend schemas: `backend/src/features/wallet/wallet.schemas.ts` (`CreateTopUpSchema`, `SubmitTopUpProofSchema`), `backend/src/features/admin/admin.schemas.ts` (`ReviewWithdrawalSchema`, `ToggleFeaturedCampaignSchema`), `backend/src/features/brand/brand.schemas.ts` (`UpdateBrandProfileSchema`), `backend/src/features/social-account/social-account.validators.ts` (`ValidateVideoUrlSchema`, `BuildValidateVideoUrlSchema`), `backend/src/features/submission/submission.validators.ts` (`SaveDraftSubmissionSchema`, `FinalSubmitVideoSchema`)
  - Frontend schemas & link sinks: `frontend/src/features/brand/schemas/brand.schemas.ts`, `frontend/src/features/wallet/schemas/payout-account.schemas.ts`, `frontend/src/features/admin/components/AdminFifoSubmissionRow.tsx`, `frontend/src/features/admin/components/AdminTopUpProofDialog.tsx`, `frontend/src/features/admin/components/AdminWithdrawalKycDialog.tsx`, `frontend/src/features/brand/components/PayoutAccountCard.tsx`, `frontend/src/features/wallet/components/BrandTopUpDialog.tsx`
- **Root Cause:** Zod `.url()` previously accepted non-HTTP schemes such as `javascript:`, `data:`, and `vbscript:`, and 5 React components rendered raw DB URLs inside `<a href={...} target="_blank">` without `SanitizeHttpUrl`. Additionally `AdminFifoSubmissionRow.tsx` used `rel="noreferrer"` without `noopener`.
- **Fix Applied:**
  - Added shared `CreateHttpUrlSchema` (`backend/src/utils/url-validation.ts`) restricting all URL inputs via `z.url({ protocol: /^https?$/ })`.
  - Added `/^https?:\/\//i` guards to frontend Zod schemas (`brand.schemas.ts`, `payout-account.schemas.ts`).
  - Sanitized all 5 frontend link sinks via `SanitizeHttpUrl` and enforced `rel="noopener noreferrer"`.

#### [CRIT-02 | P0] Dangerous Default Auto-Refund on Admin `REJECT_CAMPAIGN` for Unverified Manual Transfers — **Fixed**
- **Area:** Financial Integrity / Moderation
- **Locations:** `backend/src/features/admin/admin.schemas.ts` (`AdminModerateCampaignSchema`), `backend/src/features/admin/admin.handlers.ts` (`ModerateCampaign`), `frontend/src/features/admin/components/AdminRejectDialog.tsx`
- **Root Cause:** `refundConfirmedManualPayment` previously defaulted to `true` in Zod, checked `!== false` in `ModerateCampaign`, and initialized to `true` (`useState(true)`) in `AdminRejectDialog`. An admin rejecting a campaign submitted with a fake bank transfer receipt without unchecking the box would credit withdrawable cash into the Brand's wallet.
- **Fix Applied:** Changed the default to `false` in `AdminModerateCampaignSchema` and `AdminRejectDialog.tsx`, and tightened `ModerateCampaign` to require strict `input.refundConfirmedManualPayment === true` before crediting manual transfer refunds. Confirmed in E2E (`5.2`) and `admin.test.ts`.

#### [CRIT-03 | P0] Inactive Scheduled 12-Hour View Sync & Settlement Cron in Vercel Production — **Fixed**
- **Area:** Revenue / Core Cron Engine / Deployment Config
- **Locations:** `backend/vercel.json`, `backend/src/features/cron/cron.routes.ts`, `backend/src/features/cron/cron.handlers.ts`, `backend/src/features/cron/cron.constants.ts`, `backend/.env.example`
- **Root Cause:** `vercel.json` had no `crons` entry, `.env.example` disabled in-process timers (`CRON_ENABLED="false"`), and `/admin/cron/metrics-sync` required an interactive `Role.ADMIN` JWT cookie, leaving automated 12-hour syncs inactive on serverless deployments.
- **Fix Applied:**
  - Added `TriggerScheduledMetricsSync` on `/admin/cron/scheduled-sync` (`GET`/`POST`) protected by constant-time SHA-256 `timingSafeEqual` verification of `Authorization: Bearer <CRON_SECRET>` (`503` when unset, `401` on invalid bearer).
  - Configured `backend/vercel.json` with two Vercel Hobby-compatible once-daily crons (`0 23 * * *` -> `/admin/cron/scheduled-sync?slot=06wib` and `0 11 * * *` -> `/admin/cron/scheduled-sync?slot=18wib` = 06:00 & 18:00 WIB) and documented `CRON_SECRET` in `backend/.env.example`.

#### [CRIT-04 | P0] Content-Type Spoofing on Image Upload Endpoints (`UploadTopUpProof`, `UploadBrandLogo`, `UploadBrandPayoutProof`) — **Fixed**
- **Area:** Security / File Upload
- **Locations:** `backend/src/utils/image-stream.ts` (new), `backend/src/features/wallet/wallet.handlers.ts`, `backend/src/features/brand/brand.handlers.ts`, `backend/src/features/wallet/wallet.constants.ts`, `backend/src/features/brand/brand.constants.ts`
- **Root Cause:** Unlike creator KYC/avatar and campaign thumbnail uploads, `UploadTopUpProof`, `UploadBrandLogo`, and `UploadBrandPayoutProof` only checked the HTTP `Content-Type` header and byte length, allowing malicious HTML/SVG payloads disguised as `image/png` to upload.
- **Fix Applied:** Created `CreateImageValidationStream` in `backend/src/utils/image-stream.ts` inspecting actual JPEG/PNG/WEBP magic bytes in streaming chunks before forwarding to Supabase Storage. Verified live in E2E (`2.2`) blocking `<svg onload=alert(1)></svg>` spoofed as `image/png` with HTTP `400`.

#### [CRIT-05 | P0] Concurrent `FinalizeCampaignSettlement` Double-Refund Race Condition — **Fixed**
- **Area:** Financial Integrity / Concurrency / Settlement Distribution
- **Locations:** `backend/src/features/admin/admin.handlers.ts` (`LockActiveCampaignForSettlementInTx`, `FinalizeCampaignSettlement`)
- **Root Cause:** Although `FinalizeCampaignSettlement` issued `SELECT ... FOR UPDATE` on `campaigns`, it never re-fetched or atomically claimed `campaignStatus: ACTIVE -> FINISHED` inside `$transaction` before querying submissions and issuing refunds. Two concurrent settlement requests serialized on the lock: the second read zero remaining `APPROVED` clips and double-refunded 100% of the campaign budget to the Brand wallet.
- **Fix Applied:** Extracted `LockActiveCampaignForSettlementInTx` to re-read locked campaign state inside `$transaction`, atomically claim `ACTIVE -> FINISHED` via `tx.campaign.updateMany` (`count === 0` throws `409 CAMPAIGN_ALREADY_SETTLED`), and compute creator payouts + brand refund using fresh locked parameters. Verified in `admin.test.ts` and simultaneous `Promise.all` live PostgreSQL E2E (`7.4`).

---

### High Severity — P0 / P1

#### [HIGH-01 | P0] Social Account Ownership Hijacking via Re-Claiming Unverified Historical Handles — **Fixed**
- **Area:** Security / Attribution Integrity
- **Locations:** `backend/src/features/social-account/social-account.handlers.ts` (`RequestVerificationCode`, `VerifyTikTokBio`)
- **Root Cause:** Handle conflict checks filtered `isVerified: true, status: Status.ACTIVE`. When Creator A switched handles (setting their old handle to `isVerified: false`), Creator B could verify that handle later and trigger `upsert` on `@@unique([platform, username])`, overwriting `creatorId` on Creator A's existing `CreatorSocialAccount` row and hijacking `Submission.socialAccountId` attribution.
- **Fix Applied:** Expanded handle ownership lookups to check `(platform, username)` regardless of `isVerified`/`status`, returning `409 Conflict` whenever `creatorId !== creator.id`, and removed `creatorId` from the `upsert` `update` payload. Verified in E2E (`4.1`).

#### [HIGH-02 | P0] Missing 2-Round Submission Revision Limit — **Fixed**
- **Area:** Functionality / Product Spec Conformance
- **Locations:** `backend/prisma/schema.prisma`, `backend/prisma/migrations/20261203120000_add_submission_revision_count/migration.sql`, `backend/src/features/submission/submission.constants.ts`, `backend/src/features/submission/submission.handlers.ts` (`RequestSubmissionRevision`)
- **Root Cause:** `README.md` specifies up to 2 revision rounds on creator submissions, but no counter or limit existed, allowing brands to infinitely ping-pong `PENDING_REVIEW` <-> `REVISION_REQUESTED`.
- **Fix Applied:** Added `revisionCount Int @default(0) @map("revision_count")` on `Submission`, enforced `MAX_REVISION_ROUNDS = 2` on new `PENDING_REVIEW` -> `REVISION_REQUESTED` transitions (`400 MAX_REVISIONS_EXCEEDED`), and atomically incremented `revisionCount`. Verified in unit tests and E2E (`6.1`).

#### [HIGH-03 | P1] Incomplete `prisma/migrations` History Breaks `prisma migrate deploy` on Fresh Databases — **Open**
- **Area:** DevOps / Database Migrations
- **Locations:** `backend/prisma/migrations/` (specifically `20261124093000_multi_platform_campaigns_and_submissions/migration.sql`)
- **Root Cause:** Running `npx prisma migrate deploy` against a fresh PostgreSQL 18 database failed on `20261124093000` with `P3018 / 42P01: relation "creator_social_accounts" does not exist`. Intermediate tables (`creator_social_accounts`, `wallets`, `wallet_transactions`, `payout_requests`, `brand_payout_accounts`, `campaign_payments`, `top_up_requests`, `notifications`, `cron_sync_runs`, `cron_job_locks`) were pushed via `prisma db push` without committed migration SQL files. Also note migration `20261124093000` defines partial index `submissions_campaign_platform_external_video_active_key` directly in SQL while `schema.prisma` omits a matching filtered unique index.
- **Recommended Action:** Generate a clean squashed baseline migration capturing the full production schema before onboarding staging/CI automated migration pipelines.

#### [HIGH-04 | P0] Fail-Open Video Ownership Check on Missing `socialAccount` Snapshot — **Fixed**
- **Area:** Security / Cron Calculation
- **Locations:** `backend/src/features/cron/cron.helper.ts` (`VerifyScrapedVideoOwnership`)
- **Root Cause:** `VerifyScrapedVideoOwnership` returned `true` when `socialAccount === null`, permitting unlinked/orphaned submissions to pass author verification during automated syncs.
- **Fix Applied:** Changed fallback to fail closed (`return false`). Verified in `cron.test.ts`.

#### [HIGH-05 | P0] Brand Withdrawal Missing In-Transaction KYC & 60s Duplicate Guards — **Fixed**
- **Area:** Financial Integrity / Race Conditions
- **Locations:** `backend/src/features/wallet/wallet.handlers.ts` (`CreateWithdrawalRequest`), `backend/src/features/wallet/wallet.constants.ts`
- **Root Cause:** Unlike `CreateCreatorWithdrawal`, `CreateWithdrawalRequest` validated payout account KYC verification outside `$transaction` and lacked a 60-second duplicate submission guard.
- **Fix Applied:** Re-verified `VERIFIED` + `ACTIVE` `brandPayoutAccount` status and enforced a 60-second duplicate `PENDING` withdrawal guard inside `$transaction`, preventing concurrent KYC unlink/double-tap payouts. Verified in E2E (`8.1`).

#### [HIGH-06 | P0] Decimal Rupiah Accepted in Campaign `budget` & `cpm` Cause Truncation Drift — **Fixed**
- **Area:** Financial Calculation
- **Locations:** `backend/src/features/campaign/campaign.schemas.ts`, `backend/src/features/campaign/campaign.constants.ts`
- **Root Cause:** `cpmField` and `budgetField` only checked `.finite()` instead of `.int()`, allowing fractional Rupiah like `100000.55` to be debited in wallet payment while `ComputeCampaignFifoAllocations` floors budgets to integer Rupiah via `ToBigIntFloor`.
- **Fix Applied:** Added `.int()` integer Rupiah validation to both `cpmField` and `budgetField`. Verified in E2E (`5.1`).

#### [HIGH-07 | P1] SSRF Redirects & Unbounded Fetch Streams on External Image Proxies/Downloads — **Fixed**
- **Area:** Security / SSRF / Memory Exhaustion
- **Locations:** `backend/src/services/supabase.ts` (`FetchExternalImageSafely`, `PersistSocialAvatarToStorage`, `PersistVideoThumbnailToStorage`), `backend/src/features/social-account/social-account.handlers.ts` (`ProxySocialMediaThumbnail`)
- **Root Cause:** External media proxy/avatar fetches followed HTTP redirects automatically (allowing open redirects from allowlisted CDN hosts toward internal metadata/loopback endpoints) and lacked size/content-type/timeout bounds in `PersistSocialAvatarToStorage`.
- **Fix Applied:** Enforced `redirect: 'error'`, `AbortSignal.timeout(10_000)`, `image/*` Content-Type check, and 5 MB byte limits across `FetchExternalImageSafely` and `ProxySocialMediaThumbnail`.

#### [HIGH-08 | P1] Email Enumeration & Auth Hardening Gaps — **Partially Fixed / Open**
- **Area:** Security / Authentication
- **Locations:** `backend/src/features/authentication/auth.handlers.ts` (`VerifyEmail`, `ResendVerificationEmail`, `ResetPassword`, `ChangeAdminPassword`)
- **Status & Findings:**
  - **Fixed:** Normalized `VerifyEmail` nonexistent email response from `404 ACCOUNT_NOT_FOUND` to `400 INVALID_OR_EXPIRED_CODE`, and normalized `ResendVerificationEmail` already-verified response from `400 ACCOUNT_ALREADY_VERIFIED` to `200 CODE_RESENT_SUCCESS`. Verified in E2E (`1.5`).
  - **Open (P1):** `ResetPassword` and `ChangeAdminPassword` do not invalidate previously issued stateless JWT cookies (since `RequireAuth` performs a stateless JWT signature check without a DB `tokenVersion` check per `AGENTS.md`). Adding short cookie expiry, refresh-token rotation, or an optional revocation store is recommended post-launch. Also note `VerifyEmail` returns `{ alreadyVerified: true }` when an already-verified email submits any 6-digit format code to avoid breaking existing frontend OTP confirmation UX (`frontend/src/features/authentication/hooks/mutations.ts:159`).

#### [HIGH-09 | P0] Unsynchronized Settlement Mutations & Missing `APPROVED`-Only Guard — **Fixed**
- **Area:** Settlement Concurrency / Admin Audit Integrity
- **Locations:** `backend/src/features/admin/admin.handlers.ts` (`DisqualifySettlementSubmission`, `UpdateSettlementSubmissionViews`, `RecalculateCampaignSettlementFifo`, `SyncApprovedSubmissionsFifoInTx`), `backend/src/features/admin/admin.constants.ts`
- **Root Cause:** `DisqualifySettlementSubmission`, `UpdateSettlementSubmissionViews`, and `RecalculateCampaignSettlementFifo` modified submissions outside `campaigns FOR UPDATE` row locks and without re-checking `campaignStatus === ACTIVE` inside `$transaction`, enabling races with concurrent `FinalizeCampaignSettlement` or cron view commits. `UpdateSettlementSubmissionViews` also failed to reject non-APPROVED submissions (`PENDING_REVIEW`, `REJECTED`, `VERIFIED`).
- **Fix Applied:** Added transactional `LockActiveCampaignForSettlementInTx` + shared `SyncApprovedSubmissionsFifoInTx`, atomic conditional `submission.updateMany` (`409 SETTLEMENT_RACE_CONFLICT`), and explicit `400 SUBMISSION_NOT_ELIGIBLE_FOR_VIEWS_UPDATE` guard. Verified in `admin.test.ts`.

#### [HIGH-10 | P0] Expired Campaigns Permanently Frozen on Transient Scrape Failures & Stale `RUNNING` Cron Leaks — **Fixed**
- **Area:** Cron Reliability / View Synchronization / Serverless Operations
- **Locations:** `backend/src/features/cron/cron.engine.ts` (`CommitCampaignMetricsTransaction`, `RecoverStaleRunningCronRuns`, `ExecuteCampaignMetricsSync`, `GetCronSchedulerStatus`, `StartAutomatedCronScheduler`), `backend/src/features/cron/cron.constants.ts`
- **Root Cause:** (1) `CommitCampaignMetricsTransaction` stamped `finalSnapshotSyncedAt` on expired campaigns even when ScrapeCreators returned `TRANSIENT_ERROR` (`429`/`5xx`/timeout), permanently freezing incomplete views (`SKIP_EXPIRED_ALREADY_SNAPSHOTTED`); (2) crashed/timed-out workers kept `CronJobLock` locked for 30 minutes and left orphaned `CronSyncRun` rows stuck in `RUNNING`; (3) `GetCronSchedulerStatus` reported `isEnabled: false` in Vercel `CRON_SECRET` serverless mode (`CRON_ENABLED="false"`).
- **Fix Applied:** Prevented stamping `finalSnapshotSyncedAt` whenever any submission hits `TRANSIENT_ERROR` (preserving permanent freezes for terminal `VIDEO_UNAVAILABLE`/`OWNERSHIP_MISMATCH`), reduced `LOCK_LEASE_DURATION_MS` to 5 minutes with Stage 1/2 lease heartbeats and `RecoverStaleRunningCronRuns`, cleaned up `Cron` preview instances cleanly with `{ paused: true }` + `stop()`, and enabled status reflection when `CRON_SECRET` is configured. Verified in `cron.test.ts` and E2E (`7.5`).

#### [HIGH-11 | P1] IEEE-754 Float Drift & Rounding Inconsistency Across Reward Estimations, Reference Codes & Ledger Snapshots — **Fixed**
- **Area:** Financial Calculation Consistency
- **Locations:** `backend/src/features/admin/admin.helper.ts` (`CalculateMinimumRequiredBudget`, `GenerateSettlementTransactionRefCode`), `backend/src/features/campaign/campaign.validators.ts` (`ValidateCampaignRewardLogic`), `backend/src/features/campaign/campaign.helper.ts` (`ProcessManualCampaignPaymentDecision`), `backend/src/features/submission/submission.handlers.ts` (`JoinCampaign`), `frontend/src/features/campaign/utils/campaign-reward.ts` (`CalculateExactRewardRupiah`, `CalculateCampaignProjections`), `frontend/src/features/campaign/utils/campaign-detail.ts` (`CalculateMaxEarningsPerClip`), `frontend/src/features/home/components/HomeBenefits.tsx`
- **Root Cause:** `CalculateMaxEarningsPerClip` used `Math.round(...)` instead of backend whole-Rupiah truncation (`CalculateTargetReward`), `CalculateCampaignProjections`, `ValidateCampaignRewardLogic`, and `JoinCampaign` used IEEE-754 float division, `ProcessManualCampaignPaymentDecision` recorded pre-transaction `balanceBefore` when crediting manual transfer unique codes, `GenerateSettlementTransactionRefCode` relied on 4-digit `Math.random()`, and `NotifySettlementFinalizedForCreator` displayed `"Reward Video Telah Masuk ke Dompet"` even when `rewardAmount === 0`.
- **Fix Applied:** Unified backend and frontend calculations onto exact Sen-scaled BigInt helpers (`CalculateExactRewardRupiah`, `CalculateMinimumRequiredBudget`, `CalculateTargetReward`), derived transactional `balanceBefore = balanceAfter - uniqueCodeCredit`, switched `GenerateSettlementTransactionRefCode` to CSPRNG `randomBytes(3)` hex codes, and localized `NotifySettlementFinalizedForCreator` title for `0` reward settlements. Verified in `cron.test.ts`, `admin.test.ts`, and E2E (`7.4`).

---

### Medium Severity — P1 / P2

#### [MED-01 | P1] Broken Frontend Route Links in Notifications & Campaign Guard — **Fixed**
- **Area:** Functionality / UX Navigation
- **Locations:** `backend/src/services/notification/notification.dispatcher.ts`, `backend/src/features/wallet/wallet.handlers.ts`, `frontend/src/features/campaign/pages/CampaignDetail.tsx`
- **Root Cause:** Notification action links pointed Brands to `/brand-dashboard/campaigns/${id}/reviews`, `/brand-dashboard/campaigns/${id}`, `/brand-dashboard/campaigns`, and `/campaign-wizard/step-1?id=${id}` (all 404s; real routes are under `/brand-dashboard/brand-campaigns/...`), pointed Admins to `/admin-dashboard/topups` (real route `/admin-dashboard/top-ups`), and `CampaignDetail.tsx` redirected creators to `/dashboard/campaigns` instead of `/creator-dashboard/creator-campaigns`. Also `notification.dispatcher.ts` queried `prisma.account.findUnique` without `status: Status.ACTIVE`.
- **Fix Applied:** Corrected all action URLs to match `App.tsx` routes and updated `notification.dispatcher.ts` to query `prisma.account.findFirst({ where: { id, status: Status.ACTIVE } })`.

#### [MED-02 | P1] Creator Dashboard Estimated Earnings Ignored `minViews` & Used Float Division — **Fixed**
- **Area:** Calculation Consistency
- **Locations:** `backend/src/features/creator/creator.handlers.ts` (`GetCreatorDashboardSummary`), `backend/src/features/creator/creator.constants.ts`
- **Root Cause:** Pending/in-review submissions computed fallback `estimatedEarnings` via `Math.floor((effectiveViews / 1000) * campaignCpm)`, ignoring `minViews` eligibility thresholds and re-introducing IEEE-754 float drift (`1140` views drift).
- **Fix Applied:** Selected `minViews: true` in dashboard queries and replaced inline float math with shared BigInt `CalculateTargetReward`.

#### [MED-03 | P1] Mismatched Default Supabase Storage Bucket Fallbacks (`campaign_thumbnails` vs `campaign-thumbnails`) — **Fixed**
- **Area:** Configuration Reliability
- **Locations:** `backend/src/services/supabase.ts`, `backend/src/features/creator/creator.handlers.ts`, `backend/src/features/wallet/creator-wallet.handlers.ts`
- **Root Cause:** Several handlers fell back to `'campaign_thumbnails'` (underscore) when `SUPABASE_STORAGE_BUCKET` was unset, while `.env.example`, `campaign.constants.ts`, `brand.handlers.ts`, and `wallet.handlers.ts` used `'campaign-thumbnails'` (hyphen).
- **Fix Applied:** Standardized all fallback defaults to `'campaign-thumbnails'`.

#### [MED-04 | P1] `SaveDraftSubmission` Deterministic Selection on Multi-Submission Campaigns & `JoinCampaign` Single-Row Constraint — **Partially Fixed / Open**
- **Area:** Functionality / Edge Case
- **Locations:** `backend/src/features/submission/submission.handlers.ts` (`SaveDraftSubmission`, `JoinCampaign`)
- **Status & Findings:**
  - **Fixed:** Added `orderBy: [{ createdAt: 'desc' }]` to `SaveDraftSubmission` when `submissionId` is omitted so newer editable slots are selected first without extra DB queries.
  - **Open (P2):** In multi-submission campaigns (`maxSubmissionsPerPlatform > 1`), `JoinCampaign` only creates a single initial `JOINED` row once. Creators submitting a 2nd clip cannot save a draft via `PATCH /campaigns/:id/submission/draft` (which checks for an existing row and sees the 1st clip's `APPROVED`/`PENDING_REVIEW` status, returning `400` as observed during E2E 6.1) and instead submit subsequent clips directly via `POST /campaigns/:id/submission/submit`. Furthermore, if a creator's 1st submission is `REJECTED` on a multi-submission campaign, `JoinCampaign` returns `400 REJECTED_CANNOT_RESUBMIT` if they have not yet created another slot.

#### [MED-05 | P1] Outdated Unit Test Failure on `GetFeaturedCampaigns` & `oxlint` Purity Warnings — **Fixed**
- **Area:** Quality Assurance / Tooling
- **Locations:** `backend/tests/campaign.test.ts` (`GetFeaturedCampaigns`), `frontend/src/features/submission/components/SocialAccountConnectDialog.tsx`
- **Root Cause:** `GetFeaturedCampaigns` handler evolved to wrap rows in `EnrichCampaignEscrowMetrics(..., { hideBudgetAmounts: true })` for Creators while the test expected raw un-enriched rows. Frontend `SocialAccountConnectDialog.tsx` called `Date.now()` inside component handler scope triggering 3 `react(purity)` `oxlint` warnings.
- **Fix Applied:** Updated `GetFeaturedCampaigns` test expectation to verify budget redaction via `EnrichCampaignEscrowMetrics`, and moved timestamp computation to module-level `GetEpochMs()`.

#### [MED-06 | P2] In-Memory Settlement & Admin Summary Queries Lack DB Filtering/Pagination — **Open**
- **Area:** Performance / Scalability
- **Locations:** `backend/src/features/admin/admin.handlers.ts` (`GetAdminSettlementCampaigns` lines 308+, `GetAdminDashboardSummary` line 3537)
- **Details:** `GetAdminSettlementCampaigns` loads all `ACTIVE` and `FINISHED` campaigns with their submissions into Node memory before applying search filtering, status categorization, and pagination. Similarly `GetAdminDashboardSummary` fetches all `Wallet` rows (`prisma.wallet.findMany`) to sum balances instead of using role-grouped SQL aggregation. Acceptable for initial launch volume, but should be refactored into SQL queries/aggregations before scaling past ~1,000 campaigns.

#### [MED-07 | P2] Withdrawal Ledger `WITHDRAWAL` Transaction Logged at Approval Instead of Request Time — **Open**
- **Area:** Audit Ledger Consistency
- **Locations:** `backend/src/features/wallet/wallet.handlers.ts`, `backend/src/features/wallet/creator-wallet.handlers.ts`, `backend/src/features/admin/admin.handlers.ts` (`ReviewWithdrawalRequest`)
- **Details:** Balance is decremented when the user submits a withdrawal (`PENDING`), while `WalletTransaction` (`type: WITHDRAWAL`) is only written when Admin approves the payout, using the wallet's balance at approval time rather than at debit time (`balanceBefore`/`balanceAfter` snapshot drift if intervening top-ups/earnings occurred). Preserved to maintain existing unit test contracts (`tests/admin.test.ts:1878`).

#### [MED-08 | P2] `pg` Deprecation Warning on Concurrent Queries Within Request Handlers — **Open**
- **Area:** Database Driver Compatibility
- **Locations:** Observed during Live Postgres 18 E2E (`Promise.all` concurrent Prisma queries using `@prisma/adapter-pg`)
- **Details:** Node emitted `(pg) DeprecationWarning: Calling client.query() when the client is already executing a query is deprecated and will be removed in pg@9.0` during campaign submission/moderation. While safe under `pg` v8, audit parallel `Promise.all` blocks inside single-client interactive transactions before upgrading `pg` to v9.

---

### Low Severity — P2 (Anti-Patterns, Dead Code & `AGENTS.md` Cleanup)

#### [LOW-01 | P2] Inline Prop Interface Violation in `CreatorSubmissionsSkeleton.tsx` — **Fixed**
- **Location:** `frontend/src/features/submission/components/CreatorSubmissionsSkeleton.tsx`, `frontend/src/features/submission/types.ts`
- **Fix Applied:** Moved `CreatorSubmissionsSkeletonProps` into `submission/types.ts` per `AGENTS.md`.

#### [LOW-02 | P2] Unused Legacy / Simulation Frontend APIs & Backend Endpoint — **Open**
- **Locations:**
  - `frontend/src/features/wallet/api.ts` & `hooks/mutations.ts`: `SimulateTopUpApproval`, `SimulateWithdrawalApproval`, `SimulateCreatorEarning`, `CancelWithdrawalRequest` (no UI callers)
  - `frontend/src/features/campaign/components/AdminPaymentReviewCard.tsx` & `backend/src/features/campaign/campaign.handlers.ts` (`VerifyCampaignPayment`): superseded by `ModerateCampaign`, still referenced by existing `campaign.test.ts` unit suite.
- **Recommendation:** Remove dead simulation functions and deprecate `/campaigns/:id/payment/verify` once frontend/unit tests are pruned post-launch.

#### [LOW-03 | P2] Minor `AGENTS.md` Style Cleanups Remaining — **Open**
- **Locations:**
  - `frontend/src/main.tsx:15`: inline `'response' in error` check for React Query retry (outside component error-message flow)
  - `frontend/src/features/campaign/components/CampaignPaymentWalletOption.tsx`, `BrandTopUpDialog.tsx`, `WalletWithdrawalDialog.tsx`, `AdminKycReviewDialog.tsx`, `AdminFinalizeSettlementDialog.tsx`: `font-mono` applied on Rupiah figures / reference codes
  - `frontend/src/features/campaign/components/brief/BriefDosDonts.tsx`: bullet `•` inside `<ul>` list items
  - `frontend/src/components/ui/button.tsx:63`: `oxlint` `react(only-export-components)` warning on shadcn `buttonVariants` export

---

## End-to-End Platform Test Coverage (Local PostgreSQL 18)

Executed end-to-end against an isolated local PostgreSQL 18 instance (`127.0.0.1:5433/klipday_e2e`) with real Express middleware, cookies/JWTs, CSRF checks, Zod validators, Prisma queries/transactions, and the cron/FIFO settlement engine (external ScrapeCreators & Supabase HTTP calls stubbed in-process):

1. **Auth, Security & Recovery (`1.1`–`1.6`)**: Health check (`200`), cross-origin CSRF rejection (`403`), weak password validation (`400`), unverified login gate (`403`), wrong OTP rejection (`400`), anti-enumeration on nonexistent verify (`400`) & already-verified resend (`200`), Creator email verification, and full Forgot/Reset Password relogin flow.
2. **Profiles, XSS, Magic-Byte Uploads & KYC (`2.1`–`2.3`)**: `javascript:alert(1)` rejected (`400`), under-18 creator DOB rejected (`400`), phone format enforced (`628...`), SVG-disguised-as-PNG upload rejected (`400`), real PNG magic-byte upload (`200`), Brand Bank & Creator E-Wallet KYC creation and Admin approval.
3. **Wallet Top-Up (`3.1`)**: `javascript:` `transferProofUrl` rejected (`400`), Top-Up creation (`201`) with unique code, Admin approval crediting exact `totalPayable`.
4. **Social Account Connect & Anti-Hijacking (`4.1`)**: Bio code request, missing-code rejection (`400`), TikTok & Instagram bio verification, 30-day switch cooldown (`429`), cross-creator handle hijack blocked (`409`) even when historical handle marked `isVerified: false`.
5. **Campaign Lifecycle & Refund Safeguards (`5.1`–`5.2`)**: Float CPM/budget rejected (`400`), multi-platform creation, submit (`AWAITING_PAYMENT`), manual payment reject -> wallet pay (`IN_REVIEW`), Admin `REVISION` -> locked budget edit blocked (`400`) -> brief edit + resubmit -> `APPROVE` -> `ACTIVE`, active delete blocked (`400`), draft delete (`200`), manual-proof `REJECT_CAMPAIGN` defaulting `refundConfirmedManualPayment=false` without crediting Brand wallet, and wallet-paid `REJECT_CAMPAIGN` auto-refunding escrow.
6. **Submissions, 2-Round Revisions & Rejections (`6.1`)**: Author mismatch rejected (`400`), TikTok submission + 2 revision/resubmit cycles -> 3rd revision blocked (`400 MAX_REVISIONS_EXCEEDED`) -> `APPROVED`, multi-platform IG Reel submission -> `APPROVED`, submission reject + rejected resubmission blocked (`400`).
7. **Scheduled Cron, CPM Math, FIFO Cap, Concurrency Race & Settlement (`7.1`–`7.5`)**: `CRON_SECRET` auth (`401` invalid / `200` valid), `minViews` threshold (`800 < 1000 => Rp 0`), monotonic view dip lock (`4000 -> 3500` keeps `Rp 40,000`), viral jump (`20,000` views) capped cleanly at exact remaining budget (`100,000`), double-finalize blocked (`400`), cross-campaign duplicate video blocked (`409`), Admin disqualify -> FIFO recalculate -> settlement payout & unspent escrow refund (`Rp 40,000` to Brand), simultaneous `Promise.all` `FinalizeCampaignSettlement` double-refund blocked (`200` + `400/409`) with exact `1,140`-view BigInt reward (`Rp 1,140`), stale `RUNNING` cron run cleanup (`FAILED`), and expired campaign `TRANSIENT_ERROR` (`429`) retry recovery without premature `finalSnapshotSyncedAt` freeze (`3,500` final views).
8. **Withdrawals, Concurrency Race & Money Conservation (`8.1`–`8.2`)**: Below-minimum withdrawal blocked (`400`), cross-tenant KYC blocked (`404`), concurrent double-withdraw race (`Promise.all` of `60k` + `70k` on `100k` balance -> one `201`, one `400`), 60-second duplicate Brand withdrawal guard (`409`), cancel request + Admin reject refund, Admin approve + double-review block (`400`), and exact ledger conservation (`2,000,537 === 2,000,537 Rp`).
