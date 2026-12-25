# Klipday

A performance-driven short-form video marketplace connecting brands and creators in Indonesia. Brands run clipping or UGC campaigns with escrow budget protection; creators earn per verified view (CPM) or a fixed price per approved video.

---

## About Klipday

### The Marketplace Model
Brands and small businesses (UMKM) often face high upfront agency retainers and unpredictable influencer sponsorships with no guaranteed return on investment. At the same time, thousands of video editors and content creators (clippers) know how to create viral short-form videos but lack direct access to brand partnerships.

Klipday solves this disconnect with an escrow-backed, performance-based marketplace. Every campaign has a content format and a reward model:

- **Content format**: *Clipping* campaigns ask creators to cut the brand's source footage into short clips. *UGC* campaigns ask creators to film their own original content about the product.
- **Reward model**: *Bayar per Views (CPM)* pays for every 1,000 verified views. *Bayar per Video* pays a fixed price for every video the brand approves. Clipping is always CPM; UGC can use either model.

Creators produce and publish the videos on their own accounts, and every payout is backed by escrow funds the brand locked before the campaign went live.

### For Brands
- **Zero Wasted Spend**: Pay only for verified views on approved clips, or a fixed price only for the videos you approve.
- **Escrow Budget Protection**: Campaign funds are securely locked in escrow before a campaign goes live. Unspent budget is automatically refunded when the campaign ends.
- **Multiple Campaign Categories**: Promote physical products (e-commerce, F&B, beauty, fashion), digital services (apps, SaaS, courses), or media content.
- **Full Curation Control**: Review every submitted clip before it begins tracking views. Approve high-quality edits, request revisions (up to 2 rounds), or reject non-compliant submissions.

### For Clippers (Creators)
- **Open Earning Opportunities**: Anyone with short-form editing skills can participate—no large follower count or prior influencer status required.
- **Guaranteed Payouts**: All active campaigns are backed by pre-funded escrow. If your video is approved and gets views, your payment is guaranteed.
- **Post-First Flexibility**: Produce content according to the creative brief and post directly to your own TikTok account first, then submit the live link to Klipday.
- **Transparent Metrics**: Track verified views and accumulated earnings, with pooled minimum and maximum view thresholds on CPM campaigns and a known price per video on per-video campaigns.

---

## How It Works

### Brand Workflow
1. **Deposit Funds**: Top up your brand wallet balance via Indonesian payment methods (Bank Transfer, Virtual Account, or QRIS).
2. **Create Campaign**: Configure your campaign through a 6-step guided wizard: basic information with content format and reward model, downloadable footage/assets, creative brief and posting rules, reward terms (CPM rate and view caps, or price per video and number of videos), review summary, and escrow lock.
3. **Admin Review & Launch**: Once approved by the internal admin, the campaign budget is locked in escrow and the campaign appears live on the marketplace.
4. **Curate Submissions**: As clippers submit videos, review them in your curation queue. Approve compliant clips or request revisions with specific feedback.
5. **Settlement**: On CPM campaigns, approved videos earn per verified view until the budget is exhausted or the deadline arrives. On per-video campaigns, each approved video earns the fixed price, and the campaign is ready to settle once every slot has an approved video or the deadline arrives. Any remaining unspent escrow (including unused video slots) returns to your wallet.

### Clipper Workflow
1. **Discover Campaigns**: Browse active marketplace campaigns, review creative briefs, check the CPM rate or price per video, and download raw media assets. CPM campaigns stop accepting new clippers once 10% or less of the budget is left, since views sync once a day at 00:00 WIB and a nearly spent budget could run out before a new video is counted. Per-video campaigns stop accepting new clippers once every paid video slot is taken.
2. **Verify TikTok Handle**: Link your TikTok account using a quick, one-time profile bio verification handshake (`KD-XXXX` code). Once verified, the code can be removed from your bio immediately.
3. **Produce & Post Video**: Edit your clip using brand guidelines and required hashtags, then publish the video directly to your verified TikTok account.
4. **Submit Clip**: Open the campaign page and submit your live video using the in-context submission dialog (select directly from your recent TikTok feed or paste the video link).
5. **Earn & Withdraw**: Once approved by the brand, a CPM video accrues earnings as verified views grow (views are refreshed once a day at 00:00 WIB), while a per-video video earns the fixed price right away. Earnings reach your wallet when the admin settles the campaign. Request withdrawals to your Indonesian bank account or e-wallet once your balance reaches the minimum threshold (Rp50,000).

---

## Core Features

### Escrow & Wallet Ledger
Double-entry financial ledger managing wallet deposits, campaign budget locks, creator earnings distributions, and refunds. Unused campaign funds return to the brand balance upon settlement, ensuring zero financial risk.

### 6-Step Campaign Wizard
Self-contained campaign builder walking brands through:
- **Campaign Information**: Title, category, product description, promotional goals, content format (Clipping or UGC), and reward model (CPM or per video; clipping is always CPM).
- **Media Assets**: Upload product footage, image assets, and reference video links. Required for clipping campaigns, optional for UGC.
- **Creative Brief & Rules**: Talking points, required hashtags/mentions, dos & don'ts, and call to action.
- **Reward Terms (CPM)**: Rate per 1,000 views (minimum Rp1,000), pooled minimum and maximum views per creator, videos per creator, and total budget.
- **Reward Terms (Per Video)**: Price per approved video (minimum Rp50,000) and number of videos needed (up to 10,000). The budget is always price × number of videos, and videos per creator cannot exceed that number.
- **Campaign Period**: CPM campaigns run at least 3 months, so the end date must be at least 3 calendar months after the start date (clamped to the end of shorter months). Per-video campaigns run at least 14 days. Both are checked on Asia/Jakarta calendar days.
- **Review Summary**: Final audit of all parameters before funding.
- **Escrow Checkout**: Instant budget lock from the brand wallet.

### Per-Video Slots & Fixed Payouts
On per-video campaigns each video the brand pays for is a slot. A creator takes a slot when they submit a video, so a submitted video can never lose its paid slot to someone who submits later while it waits for review. A video keeps its slot while it waits for review or revision and once it is approved; only a rejection frees it. Joining and submitting are refused once no slot is free, guarded by a row lock so two creators can never take the last slot. Approval sets the video's payout to the price per video, views are still synced daily for the brand's reporting but never change the payout, and settlement refunds `budget - approved videos × price` to the brand.

### Anti-Hijacking TikTok Bio Verification
Account linking system using a one-time ownership challenge token (`KD-XXXX`, 10-minute expiry) verified via profile scrapers. Enforces database-level uniqueness (`@@unique([platform, username])`) to prevent account squatting, while saving social avatars permanently to object storage to avoid expiring CDN URLs.

### In-Context Post-First Submission Dialog
Two-column modal dialog embedded directly in the campaign detail page:
- **Left Column**: Campaign guidelines, reward rate (CPM or price per video), and reward metrics overview.
- **Right Column**: 4-step submission wizard covering brief compliance confirmation, handle verification, video selection (recent TikTok gallery or manual URL), and submission review.

### Creator Profile & KYC Payout Accounts
Dedicated profile and account management center for creators (clippers) featuring:
- **Personal Details & 18+ Verification**: Full legal name, date of birth (enforces 18+ eligibility threshold under UU PDP 27/2022 while remaining strictly private), Indonesian domicile city selector, short bio, and WhatsApp contact. Date of birth and WhatsApp number are mandatory at signup and cannot be cleared.
- **Content Niche Selection**: Chip-based category selector allowing clippers to pick 1–3 content specialties for tailored campaign recommendations.
- **Connected Social Accounts**: Overview of linked TikTok accounts with bio-challenge reconnect action, plus locked previews for future platforms (Instagram, YouTube).
- **KYC Payout Destinations**: Management of bank accounts and e-wallets (DANA, GoPay, OVO) with transfer proof upload and primary account designation for automated earnings withdrawals.

### Role-Adaptive Interface
Distinct interfaces tailored to user roles:
- **Brand**: Campaign creation, escrow tracking, submission review queue, and performance analytics.
- **Creator (Clipper)**: Monitoring dashboard (verified views, video earnings, withdrawable balance, submitted campaign tracking, active joined campaigns awaiting video submission, and top verified clips), campaign discovery, social account management, and wallet withdrawals.
- **Admin**: Campaign moderation, deposit slip verification, settlement reviews, and manual payout execution.

---

## Tech Stack & Architecture

### Backend (`backend/`)
- **Runtime & Language**: Node.js & TypeScript
- **Framework**: Express 5.1
- **Database & ORM**: PostgreSQL (Railway) with Prisma ORM 7.9
- **Validation & Security**: Zod 4.4, Helmet, CORS, Cookie-parser, Bcrypt, JWT
- **Architecture**: Modular feature packages (`backend/src/features/`) with fast-fail security guards, single-query tenant ownership checks, and standardized API envelopes (`SendSuccess`, `SendError`).

### Frontend (`frontend/`)
- **Framework & Language**: React 19 & TypeScript
- **Bundler & Tooling**: Vite 8
- **Styling**: Tailwind CSS v4, Lucide Icons
- **State & Data Fetching**: TanStack Query v5 & Axios
- **Forms & Validation**: React Hook Form, Zod
- **UI Primitives**: Radix UI & shadcn/ui design primitives
- **Routing**: React Router v8 (Data Router with route code splitting and lazy loading)
- **Architecture**: Modular feature packages (`frontend/src/features/`) with compile-time pure types, zero magic strings, and clean minimalist design.

---

## Project Structure

```text
klipday/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma        # Database schema, models, and enums
│   └── src/
│       ├── features/            # Modular backend feature packages
│       │   ├── authentication/  # Auth handlers, JWT cookies, rate limiting
│       │   ├── brand/           # Brand profile, KYC payout accounts, dashboard
│       │   ├── campaign/        # Campaign wizard, validation, curation
│       │   ├── creator/         # Creator profile, 18+ gate, avatar upload, dashboard
│       │   ├── health/          # Health check endpoints
│       │   ├── social-account/  # TikTok scraper & bio handshake verification
│       │   ├── submission/      # Video submission workflow & reviews
│       │   └── wallet/          # Balance ledger, creator & brand payout accounts
│       ├── middleware/          # Auth guards, role checks, error handlers
│       ├── utils/               # API response helpers (SendSuccess, SendError)
│       ├── app.ts               # Express application setup & route mounting
│       └── index.ts             # Server entry point
├── frontend/
│   └── src/
│       ├── components/ui/       # Shared UI primitives (shadcn/ui, Radix)
│       ├── features/            # Modular frontend feature packages
│       │   ├── authentication/  # Login, registration, role selection
│       │   ├── brand/           # Brand profile, location selector, payout accounts
│       │   ├── campaign/        # Campaign wizard, detail page, tabs
│       │   ├── creator/         # Creator profile, 3-tab layout, niche picker
│       │   ├── dashboard/       # Role-specific dashboard views
│       │   ├── home/            # Public marketplace discovery
│       │   ├── submission/      # In-context video submission modal
│       │   └── wallet/          # Balance view, deposit & withdrawal dialogs
│       ├── lib/                 # Axios API client & global utility helpers
│       ├── App.tsx              # Router configuration & route tree
│       └── main.tsx             # React DOM root render
└── README.md                    # Main project documentation
```

---

## Getting Started

### Prerequisites
- Node.js (>= 20.x)
- npm (>= 10.x)
- PostgreSQL database (local instance for development)

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/klipday.git
cd klipday
```

### 2. Backend Setup
```bash
cd backend
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT_SECRET, and object storage (AWS_*) credentials
# Database: locally, set NODE_ENV=development and point DATABASE_URL and DIRECT_URL at a local Postgres.
# In production both must use Railway's private host (postgres.railway.internal), which connects
# without TLS over Railway's encrypted private network; any other host is refused at startup.
# Storage: one private Railway Bucket (AWS_* variables) with two prefixes. public/ holds logos,
# avatars and thumbnails, stored as <API_PUBLIC_URL>/files/public/<path> URLs that redirect to a
# presigned URL fixed per day so browsers can cache them. private/ holds financial proofs, stored as
# /files/private/<scope>/<ownerId>/<file> URLs and opened via a 60-second presigned URL after the
# API checks that the viewer is an admin or the owning tenant.

# Generate Prisma client and apply migrations (never use `prisma db push`)
npx prisma generate
npx prisma migrate deploy
# When changing schema.prisma during development, create a migration instead:
# npx prisma migrate dev --name <change-name>

# Start development server
npm run dev
```
The backend API server will run at `http://localhost:3000`.

### 3. Frontend Setup
```bash
# In a new terminal window
cd frontend
npm install

# Start development server
npm run dev
```
The frontend client will run at `http://localhost:5173` with Vite's proxy automatically forwarding `/api` requests to the backend at port 3000.

---

## Development Scripts

### Backend (`backend/`)
- `npm run dev`: Start development server with live reload (`tsx watch`).
- `npm run build`: Compile TypeScript into production JavaScript.
- `npm run start`: Run production build.
- `npm run typecheck`: Run TypeScript compiler checks without emitting files.
- `npm test`: Run Jest automated test suite.

### Frontend (`frontend/`)
- `npm run dev`: Start Vite development server with HMR.
- `npm run build`: Run TypeScript build check and generate Vite production bundle.
- `npm run lint`: Run Oxlint code analysis.
- `npm run preview`: Preview production build locally.

---

## Production Deployment

Production deploys from the `production` branch.

| Layer | Host | Notes |
|---|---|---|
| Frontend (`https://klipday.com`, `www`) | Cloudflare Pages | Root `frontend`, build `npm run build`, output `dist`, `NODE_VERSION=22`. `VITE_*` variables are read at build time, so redeploy after changing them. No `404.html`, so Pages serves the SPA fallback. |
| Backend API (`https://api.klipday.com`) | Railway | Root `backend`, region Singapore, Serverless off, single replica. Build `npm run build`, pre-deploy `npx prisma migrate deploy`, start `npm start`, healthcheck `/health`. Variables listed in `backend/.env.example`. |
| Database | Railway Postgres | Same project and region as the backend, reached only via `postgres.railway.internal` (public TCP proxy off). App and migrations connect as the non-superuser `klipday` role. Keep scheduled backups on in the Postgres Backups tab. |
| Storage | Railway Bucket | Private S3-compatible bucket in the same project, connected with the AWS SDK variable preset. `public/` and `private/` prefixes served through `/files/public/*` and `/files/private/*`. No automatic backups or versioning. |
| DNS | Cloudflare | `api` is **DNS only** (proxying breaks per-IP auth rate limiting); `klipday.com`/`www` are proxied by Pages. |

---

## Roadmap

- **Multi-Platform Support**: Expand clipping campaigns and verification to Instagram Reels and YouTube Shorts.
- **Automated Payout Disbursement**: Direct integration with Indonesian payment gateways (e.g. Midtrans, Xendit) for automated bank and e-wallet transfers.
- **Automated View Scraping Engine**: Scheduled daily view count ingestion, anomaly detection, and fraud prevention for viral clips.
- **Brand Analytics Dashboard**: Deep-dive performance reporting on creator reach, audience engagement, and return on investment.

---

## License

This project is proprietary and confidential. All rights reserved.
