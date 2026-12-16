---
version: alpha
name: "Klipday"
description: "Klipday adalah marketplace clipping video pendek berbasis performa (CPM) dan escrow di Indonesia. Redesign Studio Slate menjaga warna crimson ikonik Klipday sambil menghadirkan permukaan gelap berlapis yang tenang, mode terang setara, hero produk anti-glow, dan hierarki data keuangan yang jernih."

colors:
  background: "#F6F7F9"
  surface: "#FFFFFF"
  surface-2: "#ECEFF3"
  border: "#DFE3EA"
  control: "#767E8E"
  text: "#111318"
  text-muted: "#555C6B"
  primary: "#E11D48"
  on-primary: "#FFFFFF"
  primary-soft: "#FDE8ED"
  success: "#0F766E"
  warning: "#B45309"
  danger: "#B91C1C"

colors-dark:
  background: "#0A0B0E"
  surface: "#12141A"
  surface-2: "#1B1E27"
  border: "#262A36"
  control: "#6B7285"
  text: "#F4F5F8"
  text-muted: "#9AA2B3"
  primary: "#E11D48"
  on-primary: "#FFFFFF"
  primary-soft: "#2B111A"
  success: "#34D399"
  warning: "#FBBF24"
  danger: "#F87171"

typography:
  display:
    fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
    fontSize: 42px
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: -0.03em
  title:
    fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.025em
  metric:
    fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.02em
    fontFeature: "tnum"
  heading:
    fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.015em
  subheading:
    fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: -0.01em
  body:
    fontFamily: "'Instrument Sans', 'Plus Jakarta Sans', system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: 0
  label:
    fontFamily: "'Instrument Sans', 'Plus Jakarta Sans', system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: 0
  small:
    fontFamily: "'Instrument Sans', 'Plus Jakarta Sans', system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0
  caption:
    fontFamily: "'Instrument Sans', 'Plus Jakarta Sans', system-ui, sans-serif"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0

rounded:
  xs: 6px
  sm: 8px
  md: 10px
  lg: 12px
  pill: 999px

spacing:
  "1": 4px
  "2": 8px
  "3": 12px
  "4": 16px
  "5": 20px
  "6": 24px
  "7": 32px
  "8": 40px
  "9": 48px
  "10": 64px

elevation:
  card: "0 1px 2px rgba(17, 19, 24, 0.04)"
  pop: "0 20px 44px -14px rgba(17, 19, 24, 0.18)"

elevation-dark:
  card: "0 0 0 1px rgba(255, 255, 255, 0.02)"
  pop: "0 24px 52px -12px rgba(0, 0, 0, 0.72)"

motion:
  fast:
    duration: 130ms
    easing: "cubic-bezier(0.2, 0, 0, 1)"
  base:
    duration: 220ms
    easing: "cubic-bezier(0.2, 0.8, 0.2, 1)"

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: 38px
    padding: 0 16px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    borderColor: "{colors.border}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    elevation: "{elevation.card}"
    height: 38px
  sidebar-nav-item-active:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text}"
    indicatorColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: 36px
  kpi-strip:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    typography: "{typography.metric}"
    rounded: "{rounded.lg}"
    elevation: "{elevation.card}"
    padding: "{spacing.5}"
  campaign-card:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    typography: "{typography.subheading}"
    rounded: "{rounded.lg}"
    elevation: "{elevation.card}"
    padding: "{spacing.4}"
  segmented-edge-control:
    backgroundColor: "{colors.surface}"
    activeBackground: "{colors.surface-2}"
    borderColor: "{colors.border}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: 36px
  typographic-status:
    textColor: "{colors.text-muted}"
    successColor: "{colors.success}"
    warningColor: "{colors.warning}"
    dangerColor: "{colors.danger}"
    typography: "{typography.small}"
  text-input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    borderColor: "{colors.border}"
    focusColor: "{colors.primary}"
    focusRing: "{colors.primary-soft}"
    errorColor: "{colors.danger}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    height: 38px
  modal-drawer:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.lg}"
    elevation: "{elevation.pop}"
    motion: "{motion.base}"
---

# Klipday design system

## Overview

Klipday is Indonesia's performance-based short-form video clipping marketplace connecting Brands/UMKM and Creators (Clippers). Brands lock budgets in escrow and pay strictly per 1,000 verified views (CPM); Clippers edit and publish TikTok videos with zero follower requirements and withdraw verified Rupiah earnings to Indonesian banks or e-wallets.

**Design read:** Responsive web platform for Indonesian creators and UMKM brands, feels clean, trustworthy and modern ("Studio Slate"), built from Linear (layered dark surfaces and quiet chrome), Stripe (tabular financial precision and crisp light-mode parity), Airbnb (visual-first marketplace card rhythm) and Vercel (anti-glow hairline discipline). Density balanced, motion quiet and purposeful.

**Personality:** Clean, Trustworthy, Modern.

**Principles**

1. **One accent, one job.** Klipday Crimson (`#E11D48`) appears strictly on primary CTAs, active progress bars, the thin sidebar active indicator, and the `Klipday.` wordmark dot. Roughly 90% of every view stays neutral so video media and Rupiah figures lead without false error impressions.
2. **Financial clarity in under 3 seconds.** CPM rates, per-clip caps, `Budget Tersisa`, `Anggaran Terpakai`, and the `00:00 WIB` view sync cadence stay visible in sans-serif tabular numerals without decorative icon boxes.
3. **Quiet chrome, focused workspace.** Solid crimson sidebar blocks and blank desktop headers are replaced by a calm left rail with a 3 px crimson active bar and a purposeful 60 px top bar carrying page context, quick search (`Ctrl K`), notifications, and one contextual primary CTA.
4. **Anti-glow, product as proof.** The public homepage replaces volumetric rose beams and abstract floating monoliths with a crisp, interactive preview of the real Creator and Brand workspace.

## Research summary

- Indonesian clippers on Clippo.id, Konten.com and KlipAja frequently report payout anxiety and surprise brief rejections ([KlipAja overview](https://klipaja.id)). Surfacing brief checklists in accordions, explicit `00:00 WIB` sync times, and the `<= 10%` remaining-budget closing rule prevents wasted edits.
- Global clipping hubs such as Whop Content Rewards succeed by placing CPM rate, remaining payout pool, and per-clip earning cap directly on marketplace cards ([Whop Content Rewards](https://whop.com)).
- 2026 SaaS benchmarks reject neon glow traps and pure `#000000` dark canvases in favor of layered charcoal surfaces, 1 px hairlines, and live product heroes that build immediate buyer trust ([SaaS UI Design](https://saasui.design), [Orbix Studio](https://orbix.studio)).

Full competitor comparison and sources: `research.md`.

## References and what we borrowed

| Reference | Borrowed | Left behind |
|---|---|---|
| Linear (`designs/linear.design.md`) | Calibrated dark charcoal elevation steps, 1 px hairlines, quiet left rail, command search | Lavender-blue accent, developer-only density |
| Stripe (`designs/stripe.design.md`) | Tabular financial clarity, trustworthy ledger tables, crisp light-mode surfaces | Indigo accent, marketing mesh backdrop, thin 300 display weight |
| Airbnb (`designs/airbnb.design.md`) | Visual-first marketplace cards, scannable metadata rhythm, single pink-red accent discipline | Rausch coral hex, 32 px pill chrome, light-only web stance |
| Vercel (`designs/vercel.design.md`) | Anti-glow hairline architecture, semibold 600 display ceiling, negative display tracking | Monochrome-only primary CTAs, multi-stop mesh banner |

## Colors

Cool-neutral surfaces carry roughly 90% of pixels across both themes. Klipday Crimson (`#E11D48`) is reserved exclusively for primary actions, active progress, and focal brand markers. Links, avatars, card borders, and Rupiah amounts stay neutral so crimson never reads as an error state in dark mode.

| Token | Light | Dark | Use for | Never for |
|---|---|---|---|---|
| background | #F6F7F9 | #0A0B0E | App canvas and landing floor | Elevated modals or popovers |
| surface | #FFFFFF | #12141A | Cards, sidebar, top bar, modals, drawers | Subtle nested hover strips |
| surface-2 | #ECEFF3 | #1B1E27 | Hover rows, active nav fill, progress tracks, skeletons | High-contrast alert banners |
| border | #DFE3EA | #262A36 | 1 px hairline dividers and card borders | Active focus outlines |
| control | #767E8E | #6B7285 | Input borders on hover, unchecked circles (3:1 UI) | Body copy |
| text | #111318 | #F4F5F8 | Headings, body copy, Rupiah totals, neutral links | Disabled captions |
| text-muted | #555C6B | #9AA2B3 | Field labels, dates, table headers, secondary metadata | Primary CTAs |
| primary | #E11D48 | #E11D48 | Primary CTA fill, active progress fill, 3 px nav indicator, logo period | Card borders, external links, avatar fallbacks |
| on-primary | #FFFFFF | #FFFFFF | Text and icons on primary crimson buttons | Text on light canvas |
| primary-soft | #FDE8ED | #2B111A | Input focus ring wash | Large card backgrounds |
| success | #0F766E | #34D399 | Plain typographic approved/verified status and positive deltas | Decorative pill borders |
| warning | #B45309 | #FBBF24 | Plain typographic awaiting-review, revision, and closing-budget notices | Onboarding tips |
| danger | #B91C1C | #F87171 | Form validation errors and permanent rejections | General alerts or brand accent |

**Contrast** (verified across light and dark modes):

| Pair | Light | Dark | Needs |
|---|---|---|---|
| text on background | 17.3:1 | 18.1:1 | 4.5:1 |
| text on surface | 18.6:1 | 16.9:1 | 4.5:1 |
| text-muted on background | 6.3:1 | 7.7:1 | 4.5:1 |
| text-muted on surface | 6.7:1 | 7.2:1 | 4.5:1 |
| on-primary on primary | 4.7:1 | 4.7:1 | 4.5:1 |
| primary on surface | 4.7:1 | 3.9:1 | 3:1 (UI component) |
| control on surface | 4.1:1 | 3.8:1 | 3:1 (UI component) |
| success on surface | 5.5:1 | 9.6:1 | 4.5:1 |
| warning on surface | 5.0:1 | 11.0:1 | 4.5:1 |
| danger on surface | 6.5:1 | 6.7:1 | 4.5:1 |

## Typography

**Plus Jakarta Sans** carries display, headings, and KPI figures with crisp Indonesian readability and a calm semibold (600) ceiling. **Instrument Sans** carries body text, controls, and ledger rows. **JetBrains Mono** is strictly limited to verification tokens (`KD-7429`), keyboard shortcuts (`Ctrl K`), and browser preview paths, never Rupiah amounts.

| Token | Size / weight / line | Use |
|---|---|---|
| display | 42 / 600 / 1.08, -0.03em | Landing hero headline |
| title | 24 / 600 / 1.2, -0.025em | Section titles and greetings |
| metric | 26 / 600 / 1.15, -0.02em, tabular | KPI strip figures and Rupiah totals |
| heading | 17 / 600 / 1.3, -0.015em | Panel, modal and drawer headings |
| subheading | 15 / 600 / 1.35, -0.01em | Campaign card titles and flow step titles |
| body | 14 / 400 / 1.55 | Campaign descriptions and form input text |
| label | 13 / 500 / 1.35 | Buttons, sidebar nav, row titles, field labels |
| small | 12 / 400 / 1.4 | Typographic statuses, dates, helper descriptions |
| caption | 11 / 500 / 1.3 | Rate labels, metadata captions, table headers |

Rules: every Rupiah figure and view count uses sans-serif `tabular-nums` (`font-variant-numeric: tabular-nums`); never drop below 11 px; never separate metadata items with middle dots (`·` or `•`), use spacing or commas instead.

## Layout and spacing

- 4 px base scale (`--space-1` 4 px through `--space-10` 64 px).
- Workspace shell: 240 px persistent left rail + 60 px sticky top bar + scrollable content region (`24 px 32 px 48 px` padding).
- Public landing container: `1200 px` max-width centered with 64 px sticky single-line navigation.
- Responsive collapse (declared via `@container app` in the mockup and matching Tailwind breakpoints in production):
  - `<= 1120 px`: 4-col KPI strip collapses to 2x2; 3-col campaign grid collapses to 2-col; 7/5 dashboard and detail splits stack to 1-col.
  - `<= 880 px`: Left sidebar collapses into a horizontal top navigation bar; command input hides; 2-col submission modal stacks vertically.
  - `<= 640 px`: KPI strip and campaign grid become 1-col; wallet ledger table transforms into stacked 2-line cards with zero horizontal scrolling.
- Primary web button targets: `38 px` standard height, `44 px` on hero CTAs.

## Elevation and shape

- Shape lock: `6 px` (`xs`) keyboard tags, `8 px` (`sm`) inputs/nav items/thumbnails, `10 px` (`md`) buttons/segmented controls/compact cards, `12 px` (`lg`) primary panels/campaign cards/modals/drawers, `999 px` (`pill`) avatars, progress bars, and landing role switcher.
- Elevation: light mode relies on 1 px `border` hairlines plus ultra-subtle `card` shadow; dark mode relies on tonal surface stepping (`#0A0B0E` -> `#12141A` -> `#1B1E27`) and 1 px hairlines. `pop` shadow is reserved for modals, drawers, and the landing workspace preview frame.

## Components

- **Buttons:** Primary crimson fill (`38 px`), secondary surface + 1 px hairline, ghost for dismissals. Pressed state scales to `0.98`; focus shows a 2 px crimson outline with 2 px offset. One primary filled button per view.
- **Quiet Sidebar & Top Bar:** Active navigation item uses `surface-2` background, full-contrast `text`, and a 3 px vertical crimson accent bar on the left edge (never a solid red pill block). Top bar shows current page title, sync caption, quick search trigger (`Ctrl K`), notification icon, and one contextual CTA.
- **Hairline KPI Strip:** Four equal columns joined inside one `12 px` bordered frame via `1 px` gaps (`background: border`). Zero decorative icon boxes; strictly label, tabular metric, and optional comparison note.
- **Typographic Statuses:** Plain `12 px` medium text paired with a filled Phosphor icon (`success` for Disetujui/Aktif, `warning` for Menunggu Review/Perlu Revisi/Hampir Tutup, `danger` for Ditolak, `text-muted` for Selesai). Zero bordered or tinted pill chips.
- **Campaign Card:** 16:9 brand visual, neutral avatar + brand name + category, title, 2-col CPM / Maks per Klip strip, and honest `Budget Tersisa` progress bar that flips to `warning` when `<= 10%`.
- **2-Tier Compact Queue Cards:** Used in narrow sidebar widgets (Brand pending reviews and Creator joined campaigns): Tier 1 shows thumbnail + uncramped metadata; Tier 2 renders a full-width action button below.
- **Seamless Edge-to-Edge Segmented Controls:** `0 px` inner padding, `overflow: hidden`, `1 px` vertical dividers between tabs so active backgrounds flush cleanly against outer rounded corners.
- **In-Context Modals & Drawers:** 2-column submission modal keeps CPM and brief rules visible on the left while submitting TikTok links on the right; Brand curation drawer keeps the pending queue visible behind the scrim.

## Motion

| Token | Duration / easing | Used for |
|---|---|---|
| fast | 130 ms, `cubic-bezier(0.2, 0, 0, 1)` | Button hover/press, nav highlight, input focus |
| base | 220 ms, `cubic-bezier(0.2, 0.8, 0.2, 1)` | Modal entry, review drawer slide-in, view transitions |

Reduced motion (`prefers-reduced-motion: reduce`) disables shimmer, slide, scale, and color transitions while preserving immediate state feedback.

## Iconography and imagery

- Phosphor Icons (Regular weight for inactive chrome and actions, Fill weight for active navigation and semantic status indicators). In production React code, map consistently to the existing `@solar-icons/react` family without mixing icon libraries.
- Campaign posters and clip thumbnails use crisp 16:9 or 9:16 framing with subtle 1 px borders and descriptive Indonesian `alt` text. Avatars fall back to neutral `surface-2` initials (never crimson).

## Voice and microcopy

Natural, clear, zero-jargon Bahasa Indonesia. Never expose infrastructure terms ("CDN", "endpoint", "handshake") to end users.

| Do | Don't |
|---|---|
| "Anggaran terpakai Rp16.000.000 dari Rp50.000.000" | "Alokasi Anggaran 32%" |
| "Tunggu sebentar (12 dtk)..." | "Sinkronisasi CDN (12s)..." |
| "Minimal penarikan adalah Rp50.000. Ubah nominal menjadi Rp50.000 atau lebih." | "Nominal tidak valid." |
| "Semua klip sudah direview hari ini" | "Tidak ada data." |

## UX patterns

- **Navigation:** Persistent quiet sidebar on desktop (`>= 881 px`) collapsing to a single-line horizontal rail on tablet/mobile. Public landing uses a 64 px single-line header.
- **Onboarding & Activation:** Day 0 Launchpad replaces empty charts with an endowed-progress 3-step checklist (email already verified 1/3 for Creators; Top Up -> Buat Kampanye -> Kurasi for Brands). Target: first campaign explored and TikTok handle verified in under 90 seconds.
- **Engagement loop:** Cue (`00:00 WIB` view sync and open CPM marketplace) -> Action (in-context 2-column TikTok URL submission or 1-click Brand clip approval) -> Reward (verified view growth, Rupiah accrual, calm review finish line) -> Investment (linked TikTok handle, verified KYC payout bank/e-wallet, top clip track record).
- **Finish line:** Brand curation queue ends with a calm "Semua klip sudah direview hari ini" state; Creator submission ends with an honest `00:00 WIB` sync confirmation banner.
- **Notifications policy:** Event-driven only (clip approved, revision note, payout completed, matching niche campaign). No guilt nudges or fake countdown alerts.
- **Dark patterns ruled out:** No fake scarcity timers (only the real `<= 10%` escrow closing guard), no hidden fees (commission policy stated upfront in the withdrawal modal), no confirmshaming on dialog exits, no mandatory public leaderboards.

## Screens

| Screen | States | Purpose |
|---|---|---|
| Beranda (Landing) | creator, brand | Anti-glow product hero with live role-switching workspace preview |
| Dashboard Kreator | default, empty, loading, error | Daily KPI strip, submitted clips, 2-tier joined campaigns, top clips |
| Jelajah Kampanye | default, filtered, empty, loading | Featured campaign spotlight and CPM/budget-health discovery grid |
| Detail Kampanye & Submit | default, submit, verify-tiktok, submitted | Accordion brief, raw assets, neutral reward rail, 2-col submission modal |
| Dashboard Brand & Kurasi | default, review, all-reviewed, create-campaign, empty | Escrow burn overview, 2-tier review queue, split review & launch drawers |
| Dompet & Mutasi | default, withdraw, withdraw-error, empty, loading | Withdrawable balance, KYC bank status, responsive ledger, withdrawal modal |

Interactive deliverable: `klipday-mockup.html`.

## Accessibility

- All text and status tokens pass WCAG 2.2 AA (`>= 4.5:1`) and UI control tokens pass `>= 3:1` across both dark and light modes.
- Keyboard focus rings (`2 px solid primary`, `2 px` offset) appear on every interactive control; modals and drawers expose `role="dialog"` and `aria-modal="true"`.
- Status never relies on color alone: every status pairs text with a filled status icon.
- Layouts reflow cleanly at 130% zoom and across Desktop, Laptop, Tablet, and Mobile viewports.

## Do's and Don'ts

- Do keep Klipday Crimson (`#E11D48`) exclusively for primary CTA fills, progress fills, the 3 px active nav bar, and the logo period. Don't use crimson for dark-mode links, card borders, or avatar backgrounds.
- Do render statuses as plain `12 px` typography plus an icon. Don't wrap statuses or tags in bordered/tinted pill badges.
- Do separate metadata items with flex gaps or commas. Don't insert `·` or `•` bullet separators.
- Do format all Rupiah figures in sans-serif `tabular-nums`. Don't use monospace font on money amounts.
- Do label campaign consumption as `Anggaran Terpakai` or `Budget Tersisa`. Don't call it `Alokasi Anggaran`.
- Do keep one primary filled button per screen or dialog. Don't place two competing crimson buttons side by side.

## Decisions

| Question | Answer | What it changed |
|---|---|---|
| Visual direction | Studio Slate (Linear + Stripe) | Calibrated cool-charcoal dark surfaces, crisp white light surfaces, 1 px hairlines, Plus Jakarta Sans + Instrument Sans |
| Theme polarity | Dark-first with full Light parity | Default `theme: "dark"` matching Klipday identity, with every token verified for WCAG AA in Light mode too |
| Landing hero | Anti-glow live product preview | Removed volumetric rose beams and glowing monolith; replaced with interactive Creator/Brand workspace stage |
| Workspace chrome | Quiet sidebar + purposeful top bar | Removed filled crimson nav pills and empty desktop header; added 3 px crimson active bar, page context, search trigger, and primary CTA |

## Open questions

- When migrating production React code in `frontend/src/index.css`, confirm whether `Plus Jakarta Sans` + `Instrument Sans` will be installed via `@fontsource-variable` packages or whether existing `Outfit` + `Inter` should stay temporarily for zero bundle change during Phase 1 rollout.
- Confirm whether Admin moderation views (`/admin-dashboard/*`) should adopt a compact table density toggle in addition to the default Studio Slate spacing.
