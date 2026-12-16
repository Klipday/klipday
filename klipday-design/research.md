# Klipday design research
Date: 2026-12-13. Sources checked: 14.

## Product snapshot
- **What it is:** Klipday (`klipday.com`) is Indonesia's performance-driven short-form video clipping marketplace connecting Brands/UMKM and Creators (Clippers). Brands lock budgets in escrow and pay strictly per 1,000 verified views (CPM); Clippers edit & post clips to TikTok (with Instagram Reels and YouTube Shorts on the roadmap) without minimum follower requirements and withdraw verified Rp earnings to Indonesian banks or e-wallets (DANA, GoPay, OVO).
- **Audience & context:**
  - **Clippers (Creators):** Indonesian youth/freelance video editors (18+), often browsing campaigns on laptop while editing in CapCut/Premiere and checking daily views/balance on mobile web after the `00:00 WIB` view refresh.
  - **Brands / UMKM:** Indonesian D2C founders, performance marketers, and social media managers working primarily on desktop/laptop to fund wallets (VA/QRIS/Bank), launch 6-step campaigns, and rapidly review submitted clips.
- **Core jobs:**
  1. **Creator:** Scan active campaigns by CPM rate, remaining escrow budget, and brief rules -> verify TikTok via one-time bio code (`KD-XXXX`) -> post & submit live video link in-context -> monitor daily verified views and withdraw Rp balance (`>= Rp50.000`).
  2. **Brand:** Top up escrow wallet -> create campaign with brief, CPM economics, and raw footage -> approve/request revision on submitted clips in a fast review queue -> track view ROI and automatic refund of unused escrow.
  3. **Public / Landing:** Immediately understand Klipday's escrow-backed CPM model for either Creator or Brand and convert into registration without skepticism.
- **Core value moment (Aha):**
  - *Creator:* First clip gets approved by a brand and records its first Rp payout after the `00:00 WIB` view sync.
  - *Brand:* First batch of organic creator clips goes live from the review queue and drives verified views well below traditional influencer sponsorship cost.
- **Constraints (Must Not Change):**
  - Keep Klipday's signature Crimson/Rose brand color family (`#E11D48` / `#F43F5E`) and geometric K-Blade `Klipday.` logo.
  - Indonesian market copy (`id-ID`), Rupiah formatting (`Rp50.000`, no decimals, sans-serif `tabular-nums`, never `font-mono` on money), and `00:00 WIB` view sync honesty.
  - Strict anti-AI-slop rules from `AGENTS.md`: zero decorative icon boxes next to headings, zero bordered/tinted status pill badges (plain typographic statuses), zero bullet-point separators (`·`/`•`) in metadata rows, neutral external links & avatar fallbacks in dark mode, and "Anggaran Terpakai" / "Budget Tersisa" terminology (never "Alokasi Anggaran").

## Competitors and neighbors

| App | Serves | Navigation | Home focus | Look in 3 words | Engagement | Users love | Users complain | Borrow / avoid |
|---|---|---|---|---|---|---|---|---|
| **Clippo.id** | ID clippers & brands | Sidebar + campaign feed | Open CPM campaigns & view leaderboard | Loud, dark, creator-hype | Discord community, CPM payouts, challenges | Legal raw footage, Rp1.000–Rp6.000 CPM, active community | Opaque withdrawal/KYC waits, surprise rejections from missed brief rules | **Borrow:** clear raw-footage access & transparent CPM upfront. **Avoid:** noisy hype tone & hidden brief rejection traps. |
| **Konten.com / KlipAja** | ID clippers & brands | Top nav + list cards | Campaign browse + submit link | Functional, busy, uneven | Daily view sync, e-wallet cashout | Low barrier for 0-follower clippers, fast link submission | Unclear why viral views aren't credited yet, uneven trust visuals | **Borrow:** post-first live link submission speed. **Avoid:** inconsistent visual polish that looks informal to UMKM brands. |
| **Whop Content Rewards** | Global clippers & streamers | Left rail + dense feed | Active bounty pools & live paid-out bar | Energetic, dark, dense | Live payout pools, per-clip caps, real-time velocity | Instant visibility of budget remaining & $/1K views | Feels loud/Discord-native; can overwhelm traditional B2B brands | **Borrow:** visible budget-remaining progress bar & per-clip cap clarity right on cards. **Avoid:** over-gamified streamer noise. |
| **Billo** | Global D2C brands & UGC creators | Clean workspace + structured wizard | Guided brief order & deliverable inbox | Transactional, crisp, structured | Prepaid balance, weekly Stripe payouts | Structured briefs remove negotiation friction; 0% creator fee clarity | Rigid templates; creators frustrated by low acceptance odds | **Borrow:** frictionless structured brief checklists & transparent payout math. **Avoid:** opaque creator rejection without actionable reasons. |
| **Collabstr** | Brands & open creators | Top search + directory grid | Visual creator/campaign discovery | Airy, visual, shopping-like | Escrow protection, saved lists | Effortless filtering and scannable cards | Escrow release anxiety and variable quality control | **Borrow:** visual-first scannable card hierarchy & clean filter strip. **Avoid:** vague escrow status that creates payout anxiety. |
| **Linear & Stripe (Best-in-class)** | Power users & financial teams | Quiet left rail + useful top bar + Cmd-K | Decision-centric KPI strip & action queue | Calm, architectural, razor-sharp | Fast keyboard flow, instant optimistic feedback | Zero visual fatigue, crystal-clear tabular numbers, instant trust | High bar to balance density with warmth | **Borrow:** layered non-black charcoal neutrals, 1px hairlines, tabular-num financial clarity, quiet chrome. **Avoid:** cold developer jargon. |

## Patterns worth borrowing
1. **Anti-Glow Real-Product Hero** *(seen on Linear, Vercel, Stripe & 2026 SaaS leaders)* — Shows a live, crisp preview of Klipday's actual Creator/Brand workspace (switching roles updates real campaign CPM/escrow UI) instead of neon glows and abstract monoliths. Builds immediate financial trust for UMKM brands.
2. **Decision-Centric 4-Tile Hairline KPI Strip** *(seen on Stripe, Linear & modern UGC dashboards)* — Places the 4 critical metrics in a single hairline-divided strip with crisp `tabular-nums` and subtle context deltas, answering "how am I doing?" in <3 seconds without heavy charts or icon spam.
3. **Budget-Health & CPM First Campaign Cards** *(seen on Whop Content Rewards + Airbnb card rhythm)* — Every marketplace card leads with crisp 16:9 brand visual, then immediately surfaces CPM rate (`Rp5.000 / 1K views`), max payout per klip, and an honest "Budget Tersisa" progress bar (auto-marking `<10%` closing threshold).
4. **Actionable Top Bar & Quiet Sidebar Chrome** *(seen on Linear, Vercel)* — Removes the empty desktop top bar and loud solid-crimson sidebar pills. Uses a subtle neutral active surface + refined 2px crimson left accent bar in the sidebar, and turns the top bar into a purposeful header with page context, quick search (`Ctrl K`), theme toggle, and one contextual primary CTA (`Buat Kampanye` for Brand / `Cari Kampanye` for Creator).
5. **In-Context Split Review & Submission Workflows** *(seen on Frame.io / Linear / Klipday's post-first model)* — Keeps video playback, brief checklist verification, and approve/revise actions side-by-side in a clean split drawer/modal so neither clippers nor brand reviewers lose context.
6. **Transparent Settlement & Sync Timeline** *(addressing #1 Indonesian clipper complaint)* — Surfaces clear plain-language status timelines ("Disetujui Brand -> Sinkronisasi Views 00:00 WIB -> Masuk Saldo Dompet") and explicit `Dana Escrow Aman` / `Siap Ditarik` wallet states.

## What is current (2026)
- **Calm, workflow-first business apps** *(Source: web.dev / saasui.design / adminlte.io, 2026)* — **Adopt.** Layered non-pure-black dark surfaces (`#0A0A0D` -> `#111115` -> `#18181D`) and crisp light surfaces (`#FAFAFB` -> `#FFFFFF`) separated by 1px hairlines maximize clarity and reduce eye strain.
- **Heroes that show the real product** *(Source: orbix.studio / shaheermalik.com, 2026)* — **Adopt.** Replacing Klipday's volumetric rose glows and floating monolith with a sharp interactive Creator/Brand workspace preview elevates perceived legitimacy overnight.
- **One accent on a disciplined neutral base** *(Source: saasui.design / Linear / Airbnb, 2026)* — **Adopt.** Keep 90% of pixels calm neutral and let Klipday Crimson (`#E11D48` light / calibrated `#F43F5E` dark) carry only primary CTAs, active progress, and focal actions.
- **Fading: decorative tech gradients and glows** *(Source: merge.rocks / trend-log, 2026)* — **Skip / Remove.** Eliminating blurred hero beams, gradient headings, and saturated tinted cards removes "AI template" impressions and false error-state cues.
- **App-like web platform features (Baseline 2026 CSS)** *(Source: web.dev Interop 2026)* — **Adopt.** Container queries (`@container`), native `<dialog>` ergonomics, and fluid responsive breakpoints ensure identical polish across desktop, laptop, tablet, and mobile web.

## Engagement mechanics that fit
- **Core value moment (Aha):** First clip approved & earning its first verified Rp payout (Creator); first approved clip generating verified views from locked escrow (Brand).
- **Activation target:** Under 90 seconds to browse a real campaign and verify TikTok handle (Creator) or estimate view reach from a Rp budget (Brand).
- **Natural frequency:** Event-driven & daily check-in around `00:00 WIB` view refresh (Creators checking view climbs and new high-CPM campaigns; Brands checking pending clip reviews 2–4x/week).
- **The Hook Loop:**
  1. **Cue:** Daily `00:00 WIB` view sync digest or new high-CPM campaign matching creator's 1–3 chosen niches (or "3 klip menunggu review" for Brand).
  2. **Action:** One-click join campaign -> post clip -> submit live TikTok URL via in-context 2-column modal (or 1-click Approve / Request Revision in Brand review queue).
  3. **Reward:** Real verified view increment + transparent Rupiah accrual on dashboard KPI strip + milestone feedback ("Saldo siap ditarik Rp50.000+").
  4. **Investment:** Verified TikTok account linked, KYC payout destination saved, content niches selected, and top-performing clip history building creator credibility (Brand: funded escrow wallet & reusable brief templates).
- **The finish line:**
  - *Brand:* Review queue reaches "Semua klip sudah direview hari ini" — calm completion state instead of infinite noise.
  - *Creator:* Clear "Sedang dipantau — update views berikutnya 00:00 WIB" confirmation after submitting a clip, plus clear readiness badge when balance hits `Rp50.000` withdrawal threshold.
- **Return path:** Respectful, grouped notifications only for real events (clip approved, revision requested with exact brand note, withdrawal completed, new campaign in chosen niche) — zero guilt, zero fake scarcity.
- **Dark patterns explicitly ruled out:** No fake countdown timers or artificial "only 2 slots left" urgency (only real `<10%` escrow closing rules); no hidden withdrawal fees (transparent commission notice upfront); no confirmshaming on modal exits; no mandatory public leaderboards that demotivate new 0-follower clippers.

## Visual mood & reference selection
- **Keywords:** Crisp, calm, architectural, trustworthy, high-clarity, energetic-only-where-it-counts.
- **Palette family:** Klipday Crimson (`#E11D48` / `#F43F5E`) anchored on calibrated cool-neutral dark (`#0A0A0D` / `#111115` / `#18181D`) and crisp architectural light (`#F8F9FA` / `#FFFFFF`). Zero pure `#000000` halation, zero muddy dark-mode primary contrast failures.
- **Typography character:** Modern geometric neo-grotesk (`Plus Jakarta Sans` / `Inter`) with semibold (600) display ceiling, tight negative tracking on headings (`-0.025em`), and `font-variant-numeric: tabular-nums` on every Rupiah figure and view count.
- **Selected reference files from `designs/INDEX.md`:**
  1. `linear.design.md` — Dark-first layered charcoal elevation, 1px hairlines, quiet left-rail navigation, single-accent discipline.
  2. `stripe.design.md` — Financial precision, tabular-num currency display, trustworthy escrow/ledger tables, crisp light-mode surfaces.
  3. `vercel.design.md` — Anti-glow architectural grid clarity, stacked subtle elevation in light mode, weight-600 display restraint.
  4. `airbnb.design.md` — Visual-first marketplace card rhythm, clean search & category filter ergonomics, one pink-red accent voltage.

## Risks and anti-patterns
- **Crimson = Error confusion:** Because Klipday's brand color is crimson/rose, using crimson borders, red-tinted alert boxes, or red links creates false error impressions and fails dark-mode contrast. **Mitigation:** Keep crimson exclusively on filled primary CTA buttons, brand mark period, and active progress/focus indicators; keep links, avatars, cards, and borders strictly neutral.
- **Landing-to-Dashboard whiplash:** Previously the landing page looked like a neon sci-fi promo while the dashboard looked like flat default shadcn. **Mitigation:** Unify both under one cohesive token system with crisp surfaces, identical typography, and real product UI in the hero.
- **Hidden financial rules:** Indonesian clippers distrust platforms when views don't immediately equal cash. **Mitigation:** Surface `00:00 WIB` sync cadence, per-clip max cap, minimum view threshold, and escrow protection plainly in-context.

## Sources
- [Clippo.id / KlipAja Indonesian Clipper Ecosystem Overview](https://klipaja.id), 2025–2026
- [Qlipper.id Indonesian Clipping Platform Reference](https://qlipper.id), 2025–2026
- [Tirto.id & Kabar5News — Tren Profesi Clipper Indonesia](https://tirto.id), 2025–2026
- [Whop Content Rewards — Clipping Campaigns & Marketplace Mechanics](https://whop.com), 2025–2026
- [Reap Video — Whop Content Rewards Payout & CPM Guide](https://reap.video), 2025–2026
- [Billo, Insense & Collabstr UGC Marketplace Comparison & Reviews](https://billo.app), 2025–2026
- [Creator Marketplace Dashboard UI/UX Best Practices](https://newform.community), 2025–2026
- [SaaS Dashboard Dark & Light Mode Design Trends](https://saasui.design), 2025–2026
- [Anti-Glow & Clean Product Hero SaaS Landing Page Trends](https://orbix.studio), 2025–2026
- [The Death of the Glow Trap in Modern SaaS Design](https://merge.rocks), 2025–2026
- [web.dev — Interop 2026 Focus Areas & Baseline CSS Features](https://web.dev), 2026
- [Linear Design System (`designs/linear.design.md`)](file:///C:/Users/herma_1qrf8ec/.agents/skills/taste/designs/linear.design.md)
- [Stripe Design System (`designs/stripe.design.md`)](file:///C:/Users/herma_1qrf8ec/.agents/skills/taste/designs/stripe.design.md)
- [Vercel Design System (`designs/vercel.design.md`)](file:///C:/Users/herma_1qrf8ec/.agents/skills/taste/designs/vercel.design.md)
- [Airbnb Design System (`designs/airbnb.design.md`)](file:///C:/Users/herma_1qrf8ec/.agents/skills/taste/designs/airbnb.design.md)
