# Klipday landing page: design read

Date: 2026-12-16. Scope: `frontend/src/features/home` (the public `/` page only). The app's design system stays in `DESIGN.md`.

## Design read

Reading this as: a two-sided creator-economy landing page for Indonesian Gen Z clippers and UMKM brands, with a cinematic dark, editorial-tech language, leaning toward Tailwind v4 + GSAP ScrollTrigger + Motion, documentary-style generated photography and real product UI cards.

Dials: `DESIGN_VARIANCE 7`, `MOTION_INTENSITY 7`, `VISUAL_DENSITY 4`.

## What the references do (measured, 1440x900, 2026-12-16)

| | konten.com | clippo.id | ternakklip.com/id |
|---|---|---|---|
| Base | `#09090B` dark | navy black | light `#FAFAFA` |
| Accent | orange `#F54900`, radial-gradient button + inset highlight | cyan gradient pill | none, black pill |
| Display font | Neue Montreal, weight 500 | Switzer, weight 400, 64px | Geist, weight 500, 66px, -0.025em |
| Body | 20px `#B8B8B8` | Geist | Geist |
| Hero | centered, product cards wired to a center logo tile | centered, 3 clips, glowing logo tile, 3 payout cards | left text, dotted globe with people chips |
| Light | one orange horizon glow per section | one cyan beam, planet horizon | none, grey blurred ribbon |
| Imagery | real film posters, real faces, meetup photos | real videos in frames, phone in hand | real people avatars, brand logo wall |
| Motion | reveal on scroll | sticky step timeline with dots | blur-in reveals, scroll ribbon, tabbed product |

Common ground that makes them feel premium: display type at weight 400 to 500 (never bold), one light source per section, real faces and footage, small crisp product cards with believable data, few section labels.

## Why the old page felt off

- The hero copied Clippo's structure (3 clips, glowing logo monolith, 3 payout cards) and the manifesto copied TernakKlip's blurred ribbon. It read as a collage of competitors.
- Headlines in `font-bold`/`font-extrabold` Outfit, every section with a pill badge, and gradient text on the hero line.
- Hero clip photos came from hot-linked Unsplash URLs that did not load, leaving black frames.
- Three equal bento cards in "Cara Kerja", absolute claims in old constants ("Rp 0 Risiko", "100% Aman", "1.2k Online").

## Klipday's own idea: the cut

Klipday is named after the clip, and the K-blade logo is a timeline pillar with two cut blades. The page tells one story both audiences share: one long video from a brand gets cut by many clippers into many vertical clips, those clips collect views, and views turn into Rupiah.

The signature element is the crimson playhead: a thin crimson line that scrubs across footage. It appears in the hero clip, drives the scroll story, and fills the step progress in "Cara Kerja". Nothing else on the page is crimson except the primary button and the period in "Klipday." and in the slogans.

## Rules (each has a test)

1. One accent. Crimson (`#E11D48` fill, `#F43F5E` on dark lines) only on the primary CTA, the playhead and progress fills, and slogan periods. Test: is crimson on any card border, link, avatar or heading word?
2. Display type is Plus Jakarta Sans (made in Indonesia) at weight 500 to 600, `tracking-[-0.035em]`, never bold. Test: any `font-bold`/`font-extrabold` on a landing heading?
3. Body copy 16 to 18px in `zinc-400`, max 20 words in the hero subcopy. Test: count the words.
4. One light source per section, made from a generated film light leak or a single radial glow, never stacked blur blobs. Test: more than one glow layer in a section?
5. Real imagery: every image is a generated documentary photo stored in `public/assets/images/landing/`. No hot-linked stock, no text or logos inside images. Test: any `https://` image URL in home constants?
6. Shapes: pill CTAs, 24px section cards, 16px inner media, 28px phone frames. Test: any other radius on a landing surface?
7. At most 1 eyebrow label per 3 sections. Test: count small uppercase labels above headings.
8. Motion is motivated and honours `prefers-reduced-motion`: entry choreography in the hero, the scrubbed cut story, step progress, word reveal in the statement. No idle floating loops on cards. Test: does any element loop with no meaning?
9. Copy follows AGENTS.md: natural Gen Z Indonesian, slogans kept, no em-dashes, no hyphenated words, no `&`, no arrows, no fake activity, real platform numbers only, example earnings from `CAMPAIGN_EXAMPLE_CPM`.

## Page map

| # | Section | Layout family | Motion |
|---|---|---|---|
| 1 | Navbar with Creator/Brand switch | sticky bar | indicator slide |
| 2 | Hero | asymmetric split, copy left, clip stack right | GSAP entry, fan out, playhead |
| 3 | The cut | pinned scroll story | GSAP scrub: playhead cuts footage into clips |
| 4 | Cara Kerja `#cara-kerja` | step list + swapping stage | auto progress, crossfade |
| 5 | Benefit `#benefit` | asymmetric bento: calculator, photo cell, payout | reveal, live slider |
| 6 | Statement | full-bleed tilted clip wall + kinetic type | word reveal and column drift on scroll |
| 7 | FAQ `#faq` | two columns, hairline accordion | reveal |
| 8 | Closing CTA | left-aligned band on light leak, clips rising from the bottom edge | reveal |
| 9 | Footer | columns + oversized wordmark | none |

## Assumptions made without asking

- Dark only, like the current page and two of the three references. The app keeps light and dark.
- Slogans stay (`Klip Everyday. Cuan Everyday.` and `Viral Everyday. Cuan Everyday.`).
- The audience switch moves into the navbar (as konten.com does) so it stays reachable while scrolling.
- All people, handles and brands in images and cards are fictional examples.

## Implementation notes

- Every Rupiah figure on the page comes from `LANDING_EXAMPLE_CAMPAIGN` (CPM Rp12.000, budget Rp25.000.000) through `ComputeCpmReward`, so the hero cards, Cara Kerja panels and Benefit cards all agree (352.481 views pays Rp4.224.000; 1.284.930 campaign views uses Rp15.408.000 and leaves 38%).
- The cut story pins only at `lg` and up; below that it scrubs in place. With reduced motion every section shows its finished state.
- GSAP turns pin spacing off when the pinned element's parent is a flex container, so `<main>` is a plain block and the trigger sets `pinSpacing: true`.
- Light leaks always use `.light-leak-mask`, which fades all four edges; without it a section edge cuts the light into a hard line.

## Images (Nano Banana 3)

Generated on 2026-12-16 after a first attempt hit the free tier quota. The tool returns 1344 x 756 (or 756 x 1344) even when asked for 2K, so tight crops of the wide shot are kept small on screen; large clip frames use the vertical images instead. Raw outputs sit in `generated_imgs/` (not served); the served copies are webp in `frontend/public/assets/images/landing/`, about 530 KB in total.

| File | Where it is used |
|---|---|
| `podcast-wide.webp` | cut story clips (reframed crops), filmstrip, brand setup panel. The laptop logo was painted out by hand. |
| `podcast-host.webp` | hero front clip, filmstrip close ups, statement wall |
| `skincare-review.webp`, `gadget-review.webp` | hero side clips, closing band, statement wall |
| `creator-setup.webp` | Benefit reach card (creator) |
| `wall-*.webp` (street food, rain commute, warung kopi, night market, unboxing) | statement clip wall |

Shared style line used in every prompt: candid documentary photo, 35mm at night, available light, natural skin texture, slight film grain, deep blacks, one warm crimson practical light, no text, no logos, Indonesian setting. Keep every person fictional and every product unbranded, and check each new image for warped hands, garbled text, duplicated faces and real logos before shipping it.

## Hero motion

The hero should feel like live footage, not stills. All three phones play on the shared 9s clip loop, each starting at a different point (0s, 3s, 6s). The footage drifts like a handheld phone on top of the slow zoom, captions pop in word by word like auto captions and clear before the next line, and a soft light sweeps across the glass once per loop. Phones and cards bob out of phase, and the front screen spills its own colours behind the phone (ambient light, opacity only). On desktop with a mouse, the stack tilts up to 5 degrees toward the pointer: cards shift 18px and phones 6px, so the cards read as closer. Numbers never tick, because that would read as fake live activity.

## Cut story motion

Once a cut is complete, its clip rises out of the timeline: it tips up from 34 degrees, grows from 84% and sharpens from a 14px blur, with a crimson ring that matches the cut and fades as the clip settles. Then it plays on the shared clip loop, each clip starting 2.25s after the one before it. On desktop the four settle in a gentle curve (14, 5, -5 and -14 degrees), like a curved wall of screens; the 2 by 2 grid on mobile stays flat. Scrub is 1s and the pin runs 180% of the viewport, so the reveal follows the scroll smoothly instead of snapping.

## Cara Kerja creator panels

Each creator step is a short product demo modelled on the real app, not a static list, and each one starts only when it is on screen (`UseStagedSequence` waits for the panel to be in view).

- Pilih campaign: a deck of cards that mirror the real marketplace card (cover from the brand's footage, brand, title, rate per 1.000 views, TikTok, category, Budget Tersisa, join action). The clipper flicks past two campaigns, each tucking back in behind the deck so the stack never runs out, lands on Ruang Usaha and joins it.
- Posting di akunmu, kirim linknya: the real submission dialog's stepper (Brief, Akun, Video, Kirim), the verified account, and a picker with the latest videos on that account. The campaign clip is picked, sent, and lands as "Menunggu review brand" (amber, because it waits on someone).
- Views dicek tiap tengah malam: one line of verified views over seven daily syncs (labelled "Contoh klip", since the daily numbers are illustrative but end exactly at the example's 352.481 views), then the reward worked out in the open, 352 × Rp12.000 = Rp4.224.000, and when it reaches the balance.

## Cara Kerja brand panels

The brand steps are product demos too, built from the same example campaign so every figure matches the rest of the page.

- Upload video, tulis brief: the campaign form filling itself in. The footage uploads (crimson progress along the bottom of the thumbnail, then a check), the brief writes itself word by word, the rate slider glides to Rp12.000, the budget shows Rp25.000.000 with the views it covers (`ComputeViewsForBudget`), and the campaign is submitted as "Dicek admin dulu sebelum tayang".
- Pilih klip yang tayang: the review queue. The clip in focus plays next to the real decisions (Setujui, Minta Revisi, Tolak); the brand approves @dimas.cuts, sends @bayu.edit back with a note, approves @rara.klip, and the queue underneath and the pending count keep score. Rejecting exists but is not acted out.
- Bayar per 1.000 views: Anggaran Terpakai drawn as one bar, a crimson slice per clip with a thin gap, each slice appearing with its row (costed from that clip's views, the rest summed as "Klip lainnya" so the slices add up to the spent total). The campaign then finishes and the unspent 38% lights up as "Balik ke dompet Klipday".

Every Cara Kerja panel must stay at or under about 420px tall, so the 500px stage never changes height between steps on desktop or mobile.

## Voice

Research behind this: Harry Dry's landing page guide (say the value plainly, make the subtitle specific, answer the biggest objection next to the call to action), voice of customer copywriting (write with the words customers already use), open loops (start a thought the reader wants finished), and Indonesian anti AI writing guides (negative parallelism, default lists of three, uniform sentence length, empty adjectives).

- Every section opens on a moment, not a process. Creator: a two hour podcast where only a minute makes people stop scrolling; scrolling FYP at one in the morning. Brand: the ad skipped in two seconds, the KOL paid up front whose video stayed quiet.
- The page tells one story per audience. Creator: you already have the instinct for the right second, brands pay for it, here is how much, your first clip does not need to be perfect. Brand: your old videos still hold moments, clippers find them, you only pay for views that arrive, give the old video a second chance.
- Use the readers' words: FYP, scroll, worth it, tembus, ngedit, motong, KOL, dilewatin, sepi, cair.
- Avoid "X, bukan Y", lists of three verbs, mirrored two part titles, "Siap ...?", "Sekarang giliran", "Tunggu apa lagi".
- One short line under the hero buttons answers the biggest worry: no follower minimum for creators, the rate floor and refunded budget for brands.
