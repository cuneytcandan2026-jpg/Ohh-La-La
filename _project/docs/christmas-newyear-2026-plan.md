# Christmas & New Year 2026 — home hero, logo and header buttons

## Context
- The client wants a seasonal update to the home hero, the logo and the header buttons on oohlalabrasserie.com. It must stay live until **Fri 1 Jan 2027, 14:00 UK time**. UK clocks are on GMT in winter, so that is `Date.UTC(2027, 0, 1, 14)`.
- Real asset: `OhhlalaXMASS.jpeg` (1200×1600, repo root, untracked). It shows the café's tree with a red velvet bow, gold LED reindeer with red bows, the pink neon "Ooh La La" sign and a berry garland. Its colours already match the brand: neon pink logo, rose #C8476A, champagne #C9A96E, espresso.
- The Halloween 2026 theme set the pattern: date-gated, lazy-loaded after the page settles, with a master switch. Its hero hooks were written for the old `Hero.tsx`, which the redesign removed. What remains (`HalloweenGate` in App.tsx, the vite plugin, two `index.html` blocks, `src/seasonal/halloween/`) is now dead code.

## Decisions
- The user picked all four features: the living photo hero, the festive logo and header, the New Year switch-over and the cracker game.
- The user added two ideas of their own: "Add a little Christmas sparkle" and "Let it snow". Snow is now started by the visitor and is not always on.
- The user picked three extras: the sleeps-to-Christmas chip, snow that settles on the header, and the festive e-card. The shake-to-snow-globe idea was declined.
- The theme goes on when it is deployed (`FESTIVE_START` = the deploy day, 00:00). It ends at 1 Jan 2027 14:00 GMT.
- **Build in phases (the user's request, 28 Nov).** After each phase: screenshots at 1440 and 390, a short report, then **stop and wait for the user's approval** before starting the next phase. Nothing is deployed until the user says so.

## Build phases

| # | Phase | What the user sees at the end of it | Status |
|---|---|---|---|
| 0 | Clean-up | The dead Halloween code is removed; nothing visible changes | Done (inner commit f4579c3) |
| 1 | **Christmas photo hero** | The café's photo replaces the mural, with the new caption and alt text. It switches itself on and off by date, including the no-rebuild switch-off at 1 Jan 14:00 (prerender fix, preload, the head script) | Done (inner commit cb6e225), awaiting approval |
| 2 | **The photo comes alive** | Twinkling lights on the tree and the reindeer, the neon glow and the star; the "✨ Add a little Christmas sparkle" → "❄ Let it snow" → "Stop the snow" button; the tap easter eggs | Done (inner commit 164eab9), approved |
| 3 | **Logo and header** | Santa hat with a swinging pom-pom, the gift-wrapped Book button with a sparkle burst, the fairy-light nav underline, the bauble garland, snow settling on the logo and the button, the bauble favicon | Done (inner commit 4d3cd2e on branch festive-2026-header), approved; merged into festive-2026 (a4adaf8) and the worktree removed |
| 4 | **Sleeps chip and cracker** | The "12 sleeps to Christmas" chip and the pull-a-cracker game with its jokes | Done (inner commit 8956b9b), approved. Checks: `_project/scripts/festive/p4-check.mjs` 47/47, `p6-merge.mjs` 24/24, phase4-a11y clean on `/`; LCP/CLS level with the pre-Phase-4 build (a4adaf8). The chip's slot is also held, empty, in the New Year act until Phase 6 fills it |
| 5 | **Festive e-card** | The "Send a Christmas card" dialog, the card designs, sharing and download | Done (inner commit 10172d1), approved (29 Nov). Three designs (café photo, gold on espresso, baubles on cream). Checks: `_project/scripts/festive/p5-check.mjs` 127/127 (keyboard-only pass, screen-reader names, download in desktop Chrome, stubbed share sheet, the names in no request or analytics event), `p4-check.mjs` 47/47, `p6-merge.mjs` 24/24, phase4-a11y clean on `/`; LCP/CLS level with Phase 4. Still to do: the share sheet on a real iPhone and Android, now possible on the live site |
| 6 | **New Year act and wrap-up** | The party hat, the gold glitter, the countdown, tap fireworks, the midnight show and New Year confetti; the full verification pass; `FESTIVE-REVERT.md`; deploy prep (deploy only on request) | Step 1 done: festive-2026-header merged into festive-2026 (inner merge commit a4adaf8), no conflicts; the hero's snow builds the header's snow cap (`_project/scripts/festive/p6-merge.mjs`, 24/24). Step 1 approved; Phases 4 and 5 approved, so Step 2 can start. **Step 2 done (29 Nov), awaiting approval:** the New Year act, header and hero both built here (Track D never ran, so there is no festive-2026-ny-header branch). Party hat, champagne ribbon and bow, gold garland with beads, glitter cap; countdown chip, last-ten-seconds countdown, 20s midnight show with a "Stop the fireworks" pill, 1 Jan confetti, tap fireworks, "Let it glitter", New Year card, New Year cracker jokes. Checks: `p6-ny.mjs` act 34/34, midnight 16/16, stopshow 14/14, newday 10/10, calm 8/8; `p6-switch.mjs` 26→27 Dec 18/18 and 1 Jan 14:00 14/14; Christmas unchanged (`p6-merge` 24/24, `p4-check` 47/47, `p5-check` 127/127, the last two with their New Year and analytics assertions updated); phase4-a11y on / and /menu at 29 Dec same as the Christmas act; LCP and CLS level with the Christmas act. Inner commit 84e1ea9, then `festive-2026-live` (AVIF hero) merged in as 5391d96 with no conflicts; the whole suite passes again on that merged build, which serves the AVIF photo in both acts. Step 2 approved. **Step 3 done (30 Nov), awaiting approval:** full verification on the build of inner 7bb4710 (Step 2 plus main's build guard for the booking API address), with `_project/scripts/festive/p6-verify.mjs`. States 28/28 (Christmas, New Year, 1 Jan, after the end, home and /menu at 1440 and 390; after the end no festive chunk or photo is fetched); chip text on 23–27, 29 and 31 Dec and 1 Jan 13/13; reduced motion, Save-Data and 2G in both acts 36/36; keyboard and accessibility tree 32/32; touch scrolling 6/6; CPU 10/10 (0 frames scrolled away and in a hidden tab). After the end (1 Jan 14:00:05), against a build of the tag `pre-festive-2026` (worktree `C:/dev/oll-pre/inner`): six routes at 360/390/768/1440 pixel-identical, except the home page on phones, which is identical once the Phase 1 hero-height rounding is undone; the few 1–4 px left at 768/1440 also show up when the festive build is compared with itself (photo rendering noise). The viewport matches the 28 Nov live shots at 1440, and at 390 only below the rounded hero. phase4-a11y at 10 Dec, 29 Dec and 1 Jan: 14 flags each, the same 12 on /private-hire as the pre-theme build (fixed on the unmerged private-hire-polish branch) plus the two 38px hero buttons (44px tap area via `::after`). Phone LCP with gzip (scratch `serve-gz`): 8 Mbps medians about 1.0s in every state against 1.18s for the pre-theme build; slow 4G medians 2.4–2.5s everywhere, pre-theme 2.43s. CLS 0.031 (the headline's font swap, 0.033 on the pre-theme build; one 0.061 reading not reproduced in 14 traced runs). The whole Step 2 suite passes again on this build. Not covered here: the e-card share sheet on a real iPhone and Android. Steps 4–5 still to do |

## Christmas act deployed (29 Nov 2026)
- **Live on www.oohlalabrasserie.com since 29 Nov**, at the user's request: Phases 1–5, the Christmas act only. Outer commit 985e1ae on `main` (pushed). Built from inner branch `festive-2026-live` (f611cc2 = Phase 5 10172d1 + the AVIF fix below); inner `main` fast-forwarded to f611cc2. Tag `pre-festive-2026` marks the state before the theme in both repos (inner 60711ce, outer b32735a).
- **Speed fix, AVIF hero (inner f611cc2).** The "gap since Phase 2" was noise: Phase 1 and Phase 5 time the same. The real gap was against the pre-festive site, and it came from the photo's weight: the busy Christmas photo was 134 KB as WebP on phones, against 72 KB for the mural. Each crop now also comes as AVIF q42 (phone 72 KB, desktop 79–123 KB) with WebP as fallback; the head preload asks for the AVIF with `type="image/avif"`. Throttled phone (390@3x, slow 4G, 4× CPU, gzip), 8 loads each: median LCP 2.60 s, against 2.96 s for the pre-festive build (which also has 6 s loads from its double-LCP bug) and 3.22 s for the WebP festive build. Live after deploy: 1.7–2.5 s on warm loads. Files: `scripts/convert-festive-hero.mjs`, `public/seasonal/festive/*.avif`, `src/seasonal/festive/hero.ts`, `vite-plugin.ts`, `index.html` (one line in the FESTIVE block), `HomeHero.tsx` (two `<source>`s), `public/.htaccess` (AVIF type and cache).
- **Track C: merge `festive-2026-live` into `festive-2026`** before the Phase 6 deploy, or the AVIF fix is lost. It touches none of the files Track C had changed on 29 Nov; in HomeHero.tsx it only adds two `<source>` lines.
- **Until Phase 6 is deployed**, the New Year act (from 27 Dec) shows the Christmas photo with the caption "New Year at Ooh La La", no effects or header decorations, and the chip's empty slot. Phase 6 should go live before 27 Dec.
- `private-hire-polish` (inner e172a38, outer e5496fd) is still not live. If it is deployed later, merge it onto the new `main` in both repos, or the deploy drops the theme.
- Checks on the deployed build: p4 47/47, p5 127/127, p6-merge 24/24; the files each screen downloads (one AVIF each, WebP when AVIF is off); after 1 Jan 14:00 the home page is pixel-identical to the pre-festive build at 1440, and at 390 differs only by sub-pixel line shifts from Phase 1's whole-pixel hero height. phase4-a11y flags the phone hero buttons as 38 px: their tap area is 44 px through `::after` (p4/p5 hit-test it); the audit measures the visible box and now sees them because the hero settles sooner.

Phases 2–6 are split into agent tracks (A: hero 2→4→5, B: header 3 in its own worktree, C: New Year and wrap-up 6). Prompts and the shared brief: `_project/docs/festive-2026-agent-prompts.md`.

The canvas engine and the light map now live in `src/seasonal/festive/hero/` (`heroFx.ts`, `lights.ts`), reviewed and wired in by Phase 2. The light points are the real bulbs, found in the photo. The engine's fireworks, confetti and midnight show are still unused until Phase 6.

## What visitors get: two acts that switch over by themselves

### Act 1, Christmas (from deploy to Sat 26 Dec 23:59)
1. **A photo hero that comes alive.** The mural is swapped for the café's Christmas photo, with effects drawn over it:
   - The tree's fairy lights and the reindeers' red bow lights twinkle. The glow points are pinned to photo coordinates, so they stay on the right spots however the photo is cropped.
   - The neon sign "hums": a soft pink glow that breathes, with a rare flicker.
   - The ambient twinkle and glow run for about 5 seconds when the visitor arrives, then rest. After that, every effect is started by the visitor.
   - Easter eggs: tap the tree and the lights chase; tap a reindeer and its bow blinks.
   - **Hero controls (the user's idea).** One pill button sits on the photo, bottom-left, 44px or more, and moves through three states:
     1. **"✨ Add a little Christmas sparkle".** A tap runs a "lights switch-on" sequence: a glow wave travels across the tree, the reindeer and the neon sign; a short burst of gold sparkles fires; then about 8 seconds of snow falls inside the hero.
     2. Once that ends, the button becomes **"❄ Let it snow"**, which toggles snow on for as long as the visitor wants.
     3. While it snows, the button reads **"Stop the snow"**. The site remembers the choice in localStorage.
     - Snow falls over the photo panel only, never over the text. Flakes swirl away from the cursor or a finger. Touch listeners are passive, so the effect never blocks scrolling.
     - In the New Year act, the button text becomes "✨ Add a little sparkle", which pops gold confetti and a firework, then "Let it glitter" for gold glitter in place of snow.
   - The caption reads "Christmas at Ooh La La". The H1, title and meta stay as they are (SEO).
   - **Sleeps-to-Christmas chip.** It sits in the text column above "Café & brasserie in Enfield", so it doesn't crowd the photo on phones. The text changes with the date (London days):
     - Until 23 Dec: "12 sleeps to Christmas".
     - 24 Dec: "Christmas Eve · 1 sleep to go".
     - 25 Dec: "Merry Christmas!"
     - 26 Dec: "Merry Christmas from Hertford Road".
     - In Act 2 the same chip becomes the New Year countdown.
   - **Festive e-card.** After the first sparkle, a "💌 Send a Christmas card" pill appears next to the sparkle button.
     - It opens a dialog that reuses `src/hooks/useFocusTrap.ts` and closes with Escape. The dialog has a "To" and a "From" field (24 characters at most) and a choice of 2–3 designs, such as the café photo, or the gold logo on espresso.
     - A canvas builds the card at 1080×1350 (Instagram portrait). It waits for `document.fonts.load` so Cormorant and DM Sans are ready, then adds the line "Merry Christmas from Ooh La La · 238 Hertford Road · oohlalabrasserie.com".
     - Sharing uses `navigator.share({ files })` wherever `canShare` allows it (the WhatsApp and Instagram share sheet). Otherwise the visitor gets "Download card" plus "Copy link".
     - The names never leave the device. Only an optional `festive_card_shared` event goes to GA, with no names, and GA only loads after cookie consent.
     - In Act 2 it becomes a "Happy New Year 2027" card.
     - Known risk: visitors type free text onto a card that carries the café's branding. Mitigations are the length cap and the fact that only the visitor shares the card. Accepted.
2. **Logo.** A small Santa hat sits on the "O". Its pom-pom swings on hover or tap, using a spring animation done with transforms only.
3. **Header buttons:**
   - "Book a table" is gift-wrapped, with a champagne ribbon cross and a tiny bow. On hover, a gold shimmer sweeps across and the bow wiggles. On press, 8–12 gold sparkles burst out. The label stays the same.
   - The desktop nav underline turns into a string of fairy lights that light up from left to right.
   - **Snow settles on the header**, on the home page while it's snowing. A thin cap of snow builds on top of the logo and the "Book a table" button over about 20 seconds (scaleY transform). Hovering or tapping the button shakes the snow off in a puff of flakes; the booking modal still opens as normal. The logo's cap melts away when the snow stops.
   - On the home page only, while the page is at the top: a thin berry garland with 5–7 baubles hangs from the header's lower edge. The baubles swing on hover or tap. The garland tucks away once the visitor scrolls past 60px, so it never covers content.
4. **Pull a cracker (the outside-the-box idea, and very British).** A cracker button sits in the hero. A tap pulls it: the two halves split, confetti bursts out, a paper crown pops up and a short family-friendly cracker joke appears, from a pool of about 20 originals. There is a "Pull another" button. Later, the café can swap the jokes for a treat or an offer through config.

### Act 2, New Year (Sun 27 Dec 00:00 to Fri 1 Jan 14:00)
- The Santa hat becomes a gold party hat, the snow becomes a slow drift of gold glitter and the ribbon turns champagne.
- A countdown chip in the hero reads "2027 in 4d 06h 12m".
- Tapping anywhere on the photo launches a firework from that spot. The canvas caps the number of particles.
- At 31 Dec 23:59:50 the chip counts down from 10. A 20-second fireworks show then plays for anyone on the page at midnight.
- From 1 Jan 00:00 to 14:00 the chip reads "Happy New Year 2027", with one gold confetti burst on arrival.
- **At 14:00 everything switches off by itself**, even in a tab left open. No deploy is needed on New Year's Day (see the prerender fix below).

### Left out on purpose (can be added on request)
- Advent calendar: needs 24 pieces of content from the café.
- Festive opening-hours bar: needs the café's holiday hours. Adding one later is a single config entry.
- Sound: no autoplay audio.
- Snow across the whole site: it hurts readability and battery life.

## Guardrails
- **Performance:** the festive photo is the LCP image and gets preloaded the same way the mural is now. All effects live in a lazy chunk that loads after the page load event plus idle time (the `HalloweenGate` pattern). Canvases pause when off screen (IntersectionObserver) and in hidden tabs. DPR is capped at 2. Particle counts scale with screen size (about 40 flakes on phones).
- **Reduced motion, Save-Data or 2G:** no snow, fireworks or twinkling. The static photo and the hat stay, and the cracker still works with a fade.
- **Accessibility:** automatic motion stops within 5 seconds, and anything longer is started by the visitor and has its own stop state ("Stop the snow"). That satisfies WCAG 2.2.2 without a separate pause button. Decorations are `aria-hidden`. The cracker is a `<button>`, and its joke is announced through `aria-live="polite"`. Focus-visible rings everywhere. Hero text is never covered. Contrast does not change.
- **Scope:** the logo and the Book button are festive on every page. The garland, the hero effects and the cracker appear only on the home page.

## Build

**Branch:** `festive-2026` in both repos, off `main`. `private-hire-polish` is not live; merge it in first only if it is approved.

**First:** copy this plan to `_project/docs/christmas-newyear-2026-plan.md` (the user asked for this so they can revisit it). Add a memory note pointing to it.

**Step 0: remove the dead Halloween code.** Follow the Clean option in `ohh-la-la-temp/HALLOWEEN-REVERT.md`: the App.tsx block, the vite plugin, the two `index.html` blocks, `src/seasonal/halloween/`, `public/seasonal/halloween/` and the revert guide itself. The history stays on branch `halloween-2026` and tag `pre-halloween-2026`.

**Step 1: new `ohh-la-la-temp/src/seasonal/festive/`.** Port the Halloween files rather than writing from scratch:

| File | Source / role |
|---|---|
| `config.ts` | `SEASONAL_FESTIVE` switch; `FESTIVE_START`, `NEW_YEAR_FROM = Date.UTC(2026,11,27)`, `FESTIVE_END = Date.UTC(2027,0,1,14)`; particle counts; joke list |
| `schedule.ts` | Port of `halloween/schedule.ts`: `festivePhase(now)` returns `'off' \| 'christmas' \| 'newyear'`, plus `msUntilFestiveChange`. Dev-only `?festive=christmas\|newyear\|off` and `?festive-now=<ISO>` for testing the clock |
| `useFestivePhase.ts` | Port of `useHalloweenActive.ts` |
| `FestiveGate.tsx` | Port of `HalloweenGate.tsx` (`afterPageSettles`), mounted on all routes |
| `FestiveLayer.tsx` | Mounts the logo hat, the button wrap, the garland, the snow cap, the hero effects and the hero controls |
| `hero.ts`, `FestiveHeroSources.tsx` | Festive `<source>` elements, placed first in HomeHero's `<picture>` |
| `snow.ts`, `twinkle.ts`, `neon.ts`, `fireworks.ts`, `garland.ts`, `snowcap.ts` | The effects. `twinkle.ts` holds the light coordinates as photo percentages and maps them through the object-cover math |
| `HeroControls.tsx` | The three-state pill (sparkle, then "Let it snow", then "Stop the snow"), plus the cracker and e-card buttons, bottom-left on the photo |
| `Cracker.tsx`, `ECard.tsx`, `cardCanvas.ts` | The cracker game; the e-card dialog, canvas composer and share/download fallback |
| `SleepsChip.tsx` | The sleeps-to-Christmas chip, which becomes the New Year countdown in Act 2 |
| `festive.css` | Hat, ribbon, shimmer, garland and keyframes. Transform and opacity only, spring easing |
| `vite-plugin.ts` | Port of `halloween/vite-plugin.ts`: sets `window.__ollFestiveHero` from a runtime date check |
| `assets/` | `santa-hat.svg`, `party-hat.svg`, `favicon-bauble.svg` |

**Step 2: photo.** Move the source to `_project/source-media/christmas/`. Generate `public/seasonal/festive/hero-{640,960,1200}.webp` plus a jpg fallback, based on `scripts/convert-hero.mjs` (sharp, no upscaling). Tune the crops:
- Phones show a wide band, so frame it from the neon sign down to the reindeer bows (about `50% 38%`).
- On desktop the panel is close to square (about `50% 55%`).

The 1200px width is slightly soft on 2× desktop screens. That is acceptable, so no AI extension is needed.

**Step 3: hook points.** Each sits in a marked `FESTIVE 2026 START/END` block:
- `src/App.tsx`: `<FestiveGate />`, replacing the Halloween block.
- `src/components/home/HomeHero.tsx`: `<FestiveHeroSources />` inside `<picture>`; the alt text, caption and object-position come from `useFestivePhase`; slots for the chip and the hero controls (sparkle/snow pill, cracker, e-card).
- `src/components/layout/SiteHeader.tsx`: `data-festive="logo"` and `data-festive="book"` hooks, so the layer can decorate without changing the markup.
- `index.html`: the preload and app-shell blocks read `window.__ollFestiveHero`, ported from the two Halloween blocks.
- `vite.config.ts`: `festiveHero()` plugin.
- **`scripts/prerender.mjs`, the prerender fix.** Today the prerender bakes in whichever hero is live at build time, which is why the Halloween notes say to rebuild after a theme ends. Instead, take the snapshot with the season forced off. Then inject a tiny inline script just after `<picture>` in `dist/index.html`. Scripts are allowed inside `<picture>`. That script inserts the festive `<source>` only when `window.__ollFestiveHero` is set at runtime. The visitor's clock at page load decides which hero shows, not the build date.

**Step 4: write `FESTIVE-REVERT.md`** (switch, clean removal, tag `pre-festive-2026`).

## Verification
- **Dev server:** `?festive=christmas`, `?festive=newyear` and `?festive=off`. Then the clock edges: `?festive-now=2026-12-31T23:59:50Z` (midnight show), `2027-01-01T13:59:30Z` (switch-off in an open tab) and `2026-12-26T23:59:30Z` (Christmas to New Year).
- **Build:** run `npm run build`. Serve a copy of the root on a spare port, because 3000 may be taken by Laara. Take `screenshot.mjs` shots at 1440 and 390 for each phase and compare them.
- **Checks:**
  - LCP is no worse than the current live baseline.
  - No CLS.
  - Reduced-motion emulation works.
  - `_project/scripts/redesign/phase4-a11y.mjs` passes.
  - "Stop the snow" stops the snow and is remembered on reload.
  - Touch scrolling is not blocked (Puppeteer touch emulation).
  - CPU goes idle when the hero is off screen.
- **New features:**
  - The sparkle button goes through all three states.
  - The snow cap builds up and shakes off, and the Book button still opens the booking modal.
  - The chip text is right on 23, 24, 25 and 26 Dec (`?festive-now=`).
  - The e-card shares through the share sheet on a real iPhone and Android, and falls back to download on desktop.
  - Keyboard and screen-reader pass on the e-card dialog.
- **After-end check:** with the clock faked past 1 Jan 14:00, the home page matches today's live page pixel for pixel. Compare against `_project/before-after/`.
- Commit locally and **push only when the user says so** (CLAUDE.md).
