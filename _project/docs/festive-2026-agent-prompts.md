# Festive 2026: agent prompts for Phases 2 to 6

## How to run them

- **Tracks A and B can run at the same time**, each in its own Claude Code session opened in the `Ohh La la` folder.
  - Track A works in `ohh-la-la-temp/`.
  - Track B makes its own git worktree, so the two never edit each other's files or overwrite each other's builds.
- **Track C (Phase 6) starts only after you have approved Tracks A and B.** It changes pieces from both of them.
- Every agent stops after each phase for your approval, like Phase 1.
- Copy the text block under a track's heading into a new session.

| Track | Phases | Why they're grouped | Folder and branch | Ports (dev, build) |
|---|---|---|---|---|
| A: Hero | 2, then 4, then 5 | All three sit on the hero photo. The cracker and e-card buttons share the sparkle button's row, and the e-card button appears after the first sparkle. | `ohh-la-la-temp/`, branch `festive-2026` | 5181, 3030 |
| B: Header | 3 | Logo and header only. It reads the hero's snow state through a shared file that is already committed (`snowState.ts`). | `C:/dev/ohh-la-la-festive-header`, branch `festive-2026-header` | 5182, 3031 |
| C: New Year and wrap-up | 6 | Merges A and B, then changes pieces from both. | `ohh-la-la-temp/`, branch `festive-2026` | 5181, 3030 |

---

## Shared brief (every track reads this first)

### Project
- This is the Ooh La La café website, www.oohlalabrasserie.com.
- The outer folder `Ohh La la/` is the live site, deployed to Hostinger, and it is its own git repo.
- The React source is the nested repo `ohh-la-la-temp/` (React 19, Vite 8, TypeScript, Tailwind 3.4).
- The root CLAUDE.md's "Output Defaults" (a single index.html, Tailwind from a CDN) are out of date. Follow the real stack.
- The approved plan is the source of truth for what each feature does: `_project/docs/christmas-newyear-2026-plan.md`. Read it in full before you start.
- What is done so far, all in `ohh-la-la-temp` on branch `festive-2026`:
  - Phase 0, removal of the old Halloween code (`f4579c3`)
  - Phase 1, the Christmas photo in the hero (`cb6e225`)
  - the shared files `afterPageSettles.ts` and `snowState.ts` (`9ab1efb`)

### Festive code already in place (`ohh-la-la-temp/src/seasonal/festive/`)
- `config.ts`:
  - the master switch `SEASONAL_FESTIVE`
  - the dates: `FESTIVE_START`, `NEW_YEAR_FROM` (27 Dec 00:00), `FESTIVE_END` (1 Jan 2027 14:00 UTC), `CHRISTMAS_DAY` and `NEW_YEAR`
  - the storage keys `SNOW_KEY` and `SPARKLED_KEY`
- `schedule.ts`:
  - `festivePhase(now)`, `festiveNow()` and `msUntilFestiveChange(now)`
  - `prefersCalm()`, which is true for reduced motion, Save-Data or 2G
- `useFestivePhase.ts`: a hook that returns `'off' | 'christmas' | 'newyear'`. It follows the clock in a tab left open.
- `hero.ts` and `vite-plugin.ts`: the festive photo. A head script sets `window.__ollFestiveHero` and the class `html.oll-festive-hero` before first paint.
- `FestiveGate.tsx`: mounted on every route in `App.tsx`. For now it only keeps the html class in step with the schedule.
- `afterPageSettles.ts`: resolves after the load event plus idle time. All new festive UI loads in a lazy chunk after this.
- `snowState.ts`:
  - exports `useSnowState()`, `getSnowState()`, `setSnowState()` and `subscribeSnowState()`
  - the values are `'none' | 'burst' | 'on'`
  - the hero writes it (Track A) and the header reads it (Track B). Do not change its API.
- `heroFx.ts` (canvas effects engine) and `lights.ts` (light positions on the photo) are not committed yet, and they belong to Track A. They were written before the phases were agreed.
- Test switches, on the dev server only:
  - `?festive=christmas|newyear|off`
  - `?festive-now=<ISO time>`. The clock keeps ticking from that moment.

### Rules
- **Git and deployment:**
  - Never push to GitHub.
  - Never copy `dist/` into the outer repo root, never commit in the outer repo, and never deploy.
  - Commit locally on your own track's branch only.
  - End commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Work in phases.** After each phase:
  1. Take screenshots at 1440 and 390, and look at them.
  2. Write a short report in bullets.
  3. Update that phase's row in the plan's "Build phases" table.
  4. Commit.
  5. **Stop and wait for the user's approval** before the next phase.
- **Only touch files your track owns**, as listed in your prompt. If you really need another file, say so in your report instead of editing it.
- **Marked blocks:** every change outside `src/seasonal/festive/` goes inside a marked block, so the theme can be removed cleanly:
  - in TS and CSS: `/* FESTIVE 2026 — START (see FESTIVE-REVERT.md) */` … `/* FESTIVE 2026 — END */`
  - in JSX: the same comments wrapped in `{ }`
- **Ports:**
  - Port 3000 is taken by another project. Use only your track's ports.
  - Servers on 3020, 3022, 3023 and 5180 belong to an earlier session. Leave them alone.
- **Building:**
  - Build with the full `npm run build`. It runs the prerender as well.
  - Running `scripts/prerender.mjs` on its own fails on a `dist/` that has already been prerendered.
- **No layout shift:**
  - The prerender snapshot is always taken with the season off (`window.__ollFestiveOff`).
  - So nothing may move when React replaces the snapshot, or when your lazy chunk mounts.
  - Either overlay with absolute positioning, or reserve the space with CSS keyed on `html.oll-festive-hero`, which is set before first paint.
- **Privacy:** keep the user's personal details out of anything sent to an external service.
- **Replies:** the user prefers short replies: bullets, no preamble and no recaps.

### Guardrails (from the plan)
- **Motion:**
  - Animate transform and opacity only, with spring-style easing.
  - Never use `transition-all`.
- **Canvases:**
  - Run `requestAnimationFrame` only while something moves.
  - Pause when off screen (IntersectionObserver) and in hidden tabs.
  - Cap the DPR at 2, and use fewer particles on phones.
- **When `prefersCalm()` is true:**
  - no snow, glitter, twinkling or fireworks
  - static decorations stay
  - the cracker still works, with a fade
- **Accessibility:**
  - WCAG 2.2.2: automatic motion stops within 5 seconds. Anything longer is started by the visitor and has a stop control.
  - Decorations are `aria-hidden`.
  - Every control is a real `<button>`, at least 44×44px on phones, with hover, focus-visible and active states.
  - Touch and pointer listeners are passive, so they never block scrolling.
  - Nothing covers the hero text, and contrast does not change.
- **Brand:**
  - Colours: espresso #1F1713 background, rose (the Book button), champagne #C9A96E, cream. No default Tailwind palette colours.
  - Fonts: Cormorant Garamond for display text, DM Sans for body text.
- **Christmas act only, for Tracks A and B:** render your features when the phase is `'christmas'`, and nothing extra when it is `'newyear'` or `'off'`. Phase 6 adds the New Year act.

### Testing tools
These are in the outer repo. Run them by absolute path from the `Ohh La la` folder.
- **Serve a build:** `DIST="<absolute path to dist>" PORT=<build port> node "_project/scripts/redesign/serve-dir.mjs"`. Run it in the background.
- **Screenshots with a fake clock:** `node "_project/scripts/festive/check.mjs" http://127.0.0.1:<port> <label> <ISO time> [--perf]`
  - It saves `_project/scripts/festive/shots/<label>-1440.png` and `<label>-390.png`, and prints the hero state.
  - `--perf` adds a throttled phone LCP and CLS run.
  - Start each label with your phase, for example `p2-…`, so tracks don't overwrite each other's shots.
- **Phone LCP sampler:** `node "_project/scripts/festive/lcp.mjs" <url> 8 <ISO time>`. Each run must show one hero entry. Two entries mean a regression.
- **Changeovers in an open tab:**
  - `node "_project/scripts/festive/switchover.mjs" <base> 2027-01-01T13:59:50Z 13`
  - `node "_project/scripts/festive/switchover.mjs" <base> 2026-12-26T23:59:55Z 8`
- **Accessibility sweep:** `node "_project/scripts/redesign/phase4-a11y.mjs" http://127.0.0.1:<port>`
- **Phase 1 baseline** (390px phone, throttled). Do not make these worse:
  - `check.mjs --perf`: LCP 2.6 to 2.8s, CLS 0.032 (the same as the live site)
  - `lcp.mjs`: one hero entry per run, at about 1.0 to 1.4s

---

## Track A: Hero (Phases 2, 4 and 5)

````text
You are building Track A of the Ooh La La Christmas & New Year 2026 theme: Phases 2, 4 and 5, in that order, all in the home page hero.

Read these first, in full:
1. _project/docs/festive-2026-agent-prompts.md, the section "Shared brief". It holds the rules, the code map and the test tools.
2. _project/docs/christmas-newyear-2026-plan.md, the approved plan.

WHERE YOU WORK
- In ohh-la-la-temp/, on branch festive-2026, which is already checked out.
- Track B (Phase 3) is working at the same time in a separate worktree on branch festive-2026-header. Leave it alone.
- Ports:
  - dev server: npx vite --port 5181 --strictPort --host 127.0.0.1
  - built site: port 3030, using serve-dir.mjs with DIST set to ohh-la-la-temp/dist

FILES YOU OWN
- src/components/home/HomeHero.tsx, in marked FESTIVE 2026 blocks only.
- src/index.css, only inside its existing FESTIVE 2026 block. Use it for space that must be reserved before first paint.
- src/seasonal/festive/heroFx.ts and lights.ts.
- A new folder, src/seasonal/festive/hero/, for everything else you add: the lazy layer, the controls, the chip, the cracker, the e-card, the CSS and the jokes.
- Calling setSnowState() from snowState.ts.

FILES YOU DON'T EDIT
- SiteHeader.tsx, FestiveGate.tsx, App.tsx, index.html, vite-plugin.ts and config.ts.
- Put new constants in your own files. Phase 6 may tidy them up.

PHASE 2: THE PHOTO COMES ALIVE
- Loading: lazy-load the hero layer from HomeHero after afterPageSettles(), only while the phase is 'christmas'.
- Before you wire in heroFx.ts and lights.ts, review them for bugs, clean-up and performance. Move them into hero/ if that is tidier.
- Lights:
  - The tree lights and the reindeer-bow lights twinkle, and the neon sign hums. The star glows.
  - The lights must sit on the right spots in the photo at both 1440 and 390, including the phone crop. Check this by eye on the screenshots.
- Motion on arrival: about 5 seconds of ambient motion when the visitor arrives, then it rests.
- The pill button on the photo, bottom-left, has three states:
  1. "✨ Add a little Christmas sparkle": a light wave, a gold sparkle burst, then about 8 seconds of snow.
  2. "❄ Let it snow"
  3. "Stop the snow"
- Remembering choices:
  - Remember the snow choice and whether the visitor has already sparkled, using SNOW_KEY and SPARKLED_KEY from config.ts.
  - Wrap every storage call in try/catch.
- Snow state: keep snowState.ts in step ('burst', 'on' or 'none'). The header's snow cap reads it.
- Snow behaviour:
  - Snow falls over the photo panel only.
  - Flakes swirl away from the pointer or finger.
  - All listeners are passive.
- Easter eggs:
  - Tap the tree: the lights chase.
  - Tap a reindeer: its bow blinks.
- When prefersCalm() is true: no pill and no motion.
- Checks:
  - The pill goes through all three states.
  - "Stop the snow" stops the snow and is remembered on reload.
  - Touch-scrolling over the photo still scrolls the page (use Puppeteer touch emulation).
  - The CPU goes idle when the hero is scrolled off screen or the tab is hidden.
  - LCP and CLS are no worse than the Phase 1 baseline.

PHASE 4: SLEEPS CHIP AND CRACKER
- Sleeps chip:
  - It goes in the text column, above "Café & brasserie in Enfield" (about line 59 of HomeHero.tsx).
  - Count London calendar days.
  - Wording:
    - up to 23 Dec: "N sleeps to Christmas", where N is the days left until 25 Dec
    - 24 Dec: "Christmas Eve · 1 sleep to go"
    - 25 Dec: "Merry Christmas!"
    - 26 Dec: "Merry Christmas from Hertford Road"
  - Reserve its space from the first paint with CSS keyed on html.oll-festive-hero, so nothing shifts when it appears.
  - Check the wording on 23, 24, 25 and 26 Dec with ?festive-now=.
- Pull-a-cracker:
  - A button in the hero controls row.
  - A tap splits the cracker into two halves, bursts confetti, pops up a paper crown and shows a short, family-friendly joke.
  - The jokes come from a pool of about 20 original jokes. Write your own; don't copy any from published crackers.
  - Add a "Pull another" button.
  - The joke is announced with aria-live="polite".
  - When prefersCalm() is true, use a simple fade.
  - Keep the jokes in one list, so the café can later swap them for a treat or an offer.

PHASE 5: FESTIVE E-CARD
- The button: a "💌 Send a Christmas card" pill appears next to the sparkle pill after the first sparkle. When prefersCalm() is true it shows straight away, since there is no sparkle.
- The dialog:
  - Reuse src/hooks/useFocusTrap.ts.
  - It closes with Escape and returns focus to the button.
  - It has "To" and "From" fields, 24 characters at most.
  - It offers 2 or 3 designs, for example the café photo, or the gold logo on espresso.
- The card image:
  - Draw it on a 1080×1350 canvas.
  - Wait for document.fonts.load for Cormorant Garamond and DM Sans before drawing.
  - Footer line: "Merry Christmas from Ooh La La · 238 Hertford Road · oohlalabrasserie.com".
- Sharing:
  - Use navigator.share({ files }) where navigator.canShare allows it.
  - Otherwise, offer "Download card" plus "Copy link".
- Privacy:
  - The names never leave the device.
  - Optional analytics: track('festive_card_shared', { design }) from src/lib/analytics.ts. It only sends after cookie consent. Never send the names.
- Checks:
  - a keyboard-only pass, and screen-reader labels
  - the download fallback in desktop Chrome
- The user will test the share sheet on a real iPhone and Android phone. Tell them how. Serving on the local network (serve-dir with HOST=0.0.0.0) exposes the server on that network, so ask before you start it.

After each phase, report with the 1440 and 390 screenshots, then stop and wait for approval.
````

---

## Track B: Header (Phase 3)

````text
You are building Track B of the Ooh La La Christmas & New Year 2026 theme: Phase 3, the festive logo and header.

Read these first, in full:
1. _project/docs/festive-2026-agent-prompts.md, the section "Shared brief".
2. _project/docs/christmas-newyear-2026-plan.md, especially "2. Logo" and "3. Header buttons".

SET UP YOUR OWN WORKTREE FIRST
Track A is working in ohh-la-la-temp/ at the same time. Never edit files there.
- Create the worktree:
  git -C "C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/ohh-la-la-temp" worktree add C:/dev/ohh-la-la-festive-header -b festive-2026-header festive-2026
- Install packages:
  cd C:/dev/ohh-la-la-festive-header && npm ci
  It sits outside OneDrive on purpose, so node_modules doesn't sync.
- Ports:
  - dev server: npx vite --port 5182 --strictPort --host 127.0.0.1
  - built site: port 3031, using serve-dir.mjs with DIST=C:/dev/ohh-la-la-festive-header/dist
- The test scripts and the plan doc stay in the OneDrive folder, under "C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/_project/". Update the plan's Phase 3 row there.

FILES YOU OWN (in the worktree)
- src/components/layout/SiteHeader.tsx: only small hooks, in marked blocks. For example, data-festive="logo" on the logo link and data-festive="book" on the header's Book button. The lazy layer decorates them without restructuring the markup.
- src/seasonal/festive/FestiveGate.tsx: add a lazy FestiveLayer after afterPageSettles(), on every route, only while the phase is 'christmas'. Phase 6 adds the New Year.
- A new folder, src/seasonal/festive/header/, for the layer, the SVGs (the Santa hat and the bauble favicon) and the CSS.
- Reading useSnowState() from snowState.ts. Don't change that file.

FILES YOU DON'T EDIT
- HomeHero.tsx, src/index.css, heroFx.ts, lights.ts, config.ts, index.html and vite-plugin.ts.

BUILD (the plan has the details)
- Santa hat:
  - It sits on the "O" of the logo.
  - The logo is an image, /brand-assets/logo.webp. It is h-6 on phones and h-8 from the md breakpoint up.
  - The pom-pom swings on hover or tap, with a spring animation done with transforms only.
- Gift-wrapped Book button (the header's "Book a table" button, which reads "Book" on phones):
  - a champagne ribbon cross and a small bow
  - on hover, a gold shimmer sweeps across and the bow wiggles
  - on press, 8 to 12 gold sparkles burst out
  - the label, the accessible name and the booking modal stay exactly as they are, and the focus ring stays visible
- Fairy-light nav underline: on desktop, the nav underline (the desktopLink ::after line) becomes a string of fairy lights that light up from left to right.
- Berry garland:
  - 5 to 7 baubles hanging from the header's lower edge.
  - Home page only, and only while the page is at the top. It tucks away after 60px of scroll.
  - The baubles swing on hover or tap.
  - It never covers content and never blocks taps on what is below it.
- Snow cap:
  - On the home page, while useSnowState() is 'on' or 'burst', a thin cap of snow builds up on the logo and the Book button over about 20 seconds (scaleY).
  - Hovering over or tapping the Book button shakes the snow off in a puff of flakes. The booking modal still opens.
  - The logo's cap melts away when the snow stops.
  - Track A is building the hero's snow button at the same time. To test without it, add a dev-only switch, ?festive-snow=on|burst, behind import.meta.env.DEV, that calls setSnowState.
- Bauble favicon:
  - Show it while the phase is 'christmas'.
  - Restore the normal favicon when the season ends, including in a tab left open at the changeover.
- No layout shift: every decoration is an absolutely positioned overlay inside the lazy chunk.
- When prefersCalm() is true:
  - the hat and the gift wrapping stay, without motion
  - no sparkles, no shimmer and no snow cap

CHECKS
- Screenshots at 1440 and 390 of /, /menu and /private-hire (the private hire page uses the same header). Include one with the mobile menu open.
- The header's height and the nav positions don't change. Compare with the Phase 1 shots at _project/scripts/festive/shots/xmas-1440.png and xmas-390.png.
- The Book button still opens the booking modal with a mouse, a touch and the keyboard.
- phase4-a11y.mjs passes on / and /menu.
- LCP and CLS are no worse than the Phase 1 baseline.
- Switch-off: with ?festive-now=2027-01-01T13:59:50Z, everything festive in the header disappears at 14:00 and the normal favicon comes back.

Commit on festive-2026-header, report with the screenshots, then stop and wait for approval. Don't merge into festive-2026; Phase 6 does that.
````

---

## Track A, continued: Phases 4 and 5 (a fresh session, after the merge)

Added on 29 Nov 2026. Phase 6 Step 1 merged the header into `festive-2026` before Phases 4 and 5 had been built, so a new session picks up Track A from Phase 4.

````text
You are building Phases 4 and 5 of the Ooh La La Christmas & New Year 2026 theme, both in the home page hero: the sleeps chip and the cracker (Phase 4), then the festive e-card (Phase 5). You take over Track A from an earlier session, which built Phase 2.

Read these first, in full:
1. _project/docs/festive-2026-agent-prompts.md: the "Shared brief" section (the rules, the code map and the test tools) and the "Track A: Hero" prompt. Its Phase 4 and Phase 5 sections are your spec.
2. _project/docs/christmas-newyear-2026-plan.md, the approved plan.
3. The git log of festive-2026 in ohh-la-la-temp/, and the Phase 2 code in src/seasonal/festive/hero/, which you build on.

WHERE THINGS STAND
- Phases 0 to 3 are done and approved.
  - Phase 2, the living photo and the sparkle/snow pill, is commit 164eab9.
  - Phase 3, the header, was merged into festive-2026 as a4adaf8. That merge was Phase 6 Step 1.
- Phase 6, the New Year act, waits for you to finish. Don't build any New Year features.

WHERE YOU WORK
- In ohh-la-la-temp/, on branch festive-2026, which is already checked out. You are the only agent working there now.
- Ports:
  - dev server: npx vite --port 5181 --strictPort --host 127.0.0.1
  - built site: port 3030. A serve-dir.mjs for ohh-la-la-temp/dist may already be listening there. If so, reuse it: it reads from disk, so a rebuild shows straight away. Don't start a second one.

FILES YOU OWN
- src/components/home/HomeHero.tsx, in marked FESTIVE 2026 blocks only.
- src/index.css, only inside its existing FESTIVE 2026 block (about line 548).
- src/seasonal/festive/hero/, for everything you add: the chip, the cracker, the jokes, the e-card dialog, the card canvas and their CSS.

FILES YOU DON'T EDIT
- SiteHeader.tsx, FestiveGate.tsx, App.tsx, index.html, vite-plugin.ts, config.ts, snowState.ts and src/seasonal/festive/header/.
- If you really need one of them, say so in your report instead of editing it.

THINGS TO KNOW BEFORE YOU START
- Calm mode:
  - Today HeroLayer.tsx returns null when prefersCalm() is true, and HeroControls needs the canvas engine.
  - But in calm mode the cracker must still work (with a fade), and the e-card button must show straight away.
  - So the controls row has to render without the canvas: no sparkle pill and no motion, but the cracker and the card button.
- Space on phones:
  - The controls row sits bottom-left on a short phone photo (.oll-fx-controls in hero.css).
  - With the sparkle pill, the cracker and the card button all showing, check at 390 that the row covers neither the hero text nor the "Christmas at Ooh La La" caption.
  - Decide how the row wraps or compacts, and say what you chose.
  - Every button keeps a 44×44px tap area.
- The header's snow cap follows setSnowState() from the hero, and it works. Keep it that way.
- The chip's reserved space:
  - html.oll-festive-hero is set before first paint in both acts.
  - If you reserve the chip's space with it, the space is also there in the New Year act, where Phase 6 fills it with the countdown.
  - Until then, that space may stay empty in the New Year act, but mention it in your report.
- Regression check:
  - After each phase, run node "_project/scripts/festive/p6-merge.mjs" http://127.0.0.1:3030 <label> 2026-12-10T10:00:00Z. It must still pass 24/24.
  - It finds the sparkle pill by .oll-fx-pill and data-mode. If you change that markup, or give other buttons that class, update the script's selectors.
- The LCP baseline:
  - serve-dir.mjs doesn't gzip, so a throttled local LCP is about 3.4s today, even for the Phase 1 build.
  - Compare check.mjs --perf with a Phase 1 build (cb6e225) measured in the same session, not with the 2.6–2.8s in the Shared brief.
  - CLS stays at 0.032, and lcp.mjs shows one hero entry per run.

PHASE 4 AND PHASE 5
Build them exactly as the "Track A: Hero" prompt says, under "PHASE 4: SLEEPS CHIP AND CRACKER" and "PHASE 5: FESTIVE E-CARD", including their checks. Christmas act only.

AFTER EACH PHASE
1. Run the full npm run build. Take the 1440 and 390 screenshots, with labels starting p4- or p5-, and look at them.
2. Write a short report in bullets.
3. Update that phase's row in the plan's "Build phases" table.
4. Commit on festive-2026. Never push, and never touch the outer repo.
5. Stop and wait for the user's approval. Once Phase 5 is approved, tell the user that Track C can carry on with Phase 6 Step 2.
````

---

## Track D: New Year header (the header half of Phase 6 Step 2)

Added on 29 Nov 2026 so a third agent can work alongside the Phase 4 and 5 session. It works in its own worktree and touches only header files. Track C later merges its branch, then builds the hero half of the New Year act.

````text
You are building the New Year act of the header for the Ooh La La Christmas & New Year 2026 theme. It is the header half of Phase 6 Step 2. Track C (Phase 6) will merge your branch later and build the hero half itself.

Read these first, in full:
1. _project/docs/festive-2026-agent-prompts.md: the "Shared brief" section, and the "Track B: Header" prompt, which built the Christmas header that you now extend.
2. _project/docs/christmas-newyear-2026-plan.md, especially "Act 2, New Year", "2. Logo", "3. Header buttons" and "Guardrails".
3. The Christmas header code in src/seasonal/festive/header/ and src/seasonal/festive/FestiveGate.tsx (commit 4d3cd2e, merged into festive-2026 as a4adaf8).

WHERE THINGS STAND
- Phases 0 to 3 are done, approved and merged into festive-2026 (a4adaf8).
- At the same time, another agent is building Phases 4 and 5 (the hero chip, cracker and e-card) in ohh-la-la-temp/, on festive-2026. Never edit files there.
- The hero has no New Year effects yet. In the New Year act it shows the still photo, and that is expected.

SET UP YOUR OWN WORKTREE FIRST
1. Create the worktree:
   git -C "C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/ohh-la-la-temp" worktree add C:/dev/ohh-la-la-festive-ny-header -b festive-2026-ny-header a4adaf8
2. Install packages:
   cd C:/dev/ohh-la-la-festive-ny-header && npm ci
3. The prerender needs puppeteer-core, which is only in the outer repo. Link it in (PowerShell):
   New-Item -ItemType Junction -Path "C:\dev\ohh-la-la-festive-ny-header\node_modules\puppeteer-core" -Target "C:\Users\cuney\OneDrive\Desktop\Claude\2. CLIENT\Ohh La la\node_modules\puppeteer-core"
- Ports:
  - dev server: npx vite --port 5182 --strictPort --host 127.0.0.1
  - built site: port 3031, using serve-dir.mjs with DIST=C:/dev/ohh-la-la-festive-ny-header/dist
- The test scripts and the plan doc stay in the OneDrive folder, under "C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/_project/".

FILES YOU OWN (in the worktree, unless noted)
- src/seasonal/festive/header/: the layer, the SVGs and the CSS.
- src/seasonal/festive/FestiveGate.tsx: mount the header layer in the New Year act as well, and pass it the phase.
- In the OneDrive folder: _project/scripts/festive/header-check.mjs, which you may extend for the New Year act. Name any new scripts there starting with ny-header-.

FILES YOU DON'T EDIT
- HomeHero.tsx, src/index.css, everything in src/seasonal/festive/hero/, snowState.ts, config.ts, schedule.ts, SiteHeader.tsx, App.tsx, index.html, vite-plugin.ts, and _project/scripts/festive/p6-merge.mjs.
- If you really need one of them, say so in your report instead of editing it.

BUILD: THE NEW YEAR HEADER (27 Dec 00:00 to 1 Jan 14:00)
- Party hat:
  - On every page, the Santa hat on the "O" becomes a gold party hat.
  - It keeps the same drop-in on arrival. Its tassel or pom-pom swings on hover or tap; reuse motion.ts.
  - Transforms only.
- Gift-wrapped Book button:
  - The plan says the ribbon "turns champagne", but the Christmas ribbon is already a champagne gradient (.fx-rib in festive-header.css).
  - So keep the ribbon, the bow, the shimmer and the sparkle burst as they are. If a Christmas-only colour shows (red or green, for example), make it gold or champagne.
  - Say what you changed.
- The plan says nothing else about the New Year header. For each remaining piece, use the default below. Only recolour or switch off; add no new features. Report what you did.
  - Fairy-light nav underline: keep it. Change any red or green bulbs to gold, champagne and cream.
  - Berry garland (home page only): keep its behaviour, but hang gold, champagne and cream baubles on a gold strand, with no berries and no green.
  - Bauble favicon: Christmas only. In the New Year act, the site's normal favicon shows.
  - Snow cap becomes a glitter cap:
    - In the New Year act, the hero's "Let it glitter" button will call setSnowState() exactly as the snow does, so useSnowState() is your signal.
    - Default: the cap on the logo and the Book button becomes a fine gold glitter dusting, with the same build-up, shake-off and melt.
    - If it looks muddy on the pink logo at 390, drop it and say so.
    - To test without the hero, use the dev switches ?festive=newyear&festive-snow=on (or =burst).
- The Christmas act stays exactly as it is now. Nothing in it changes visually.
- No layout shift: the header's height and the nav positions stay the same in both acts.
- When prefersCalm() is true:
  - the party hat and the wrapping stay, without motion
  - no sparkles, no shimmer and no glitter cap

CHECKS
- Before you change anything, build the worktree once (it is a4adaf8) and run check.mjs --perf on it. That is your LCP baseline, because serve-dir.mjs doesn't gzip and local numbers run higher than the 2.6–2.8s in the Shared brief. CLS must stay at 0.032.
- New Year screenshots:
  - At 1440 and 390, of /, /menu and /private-hire, on the built site with the fake clock at 2026-12-29T10:00:00Z.
  - Include one with the mobile menu open, and close-ups of the hat, the Book button and the garland.
  - Labels start with ny-header-.
- The Christmas act is unchanged:
  - Compare /, /menu and /private-hire at 2026-12-10T10:00:00Z with the p6-s1- shots in _project/scripts/festive/shots/.
  - Run node "_project/scripts/festive/p6-merge.mjs" http://127.0.0.1:3031 ny-header-xmas 2026-12-10T10:00:00Z. It must pass 24/24.
  - If it fails only because the other agent has since updated the script for Phase 4 or 5 markup that your branch doesn't have, say so.
- Header boxes: header-check.mjs measure gives the same boxes in both acts as with the season off (2027-01-01T14:00:05Z).
- The Book button opens the booking modal with a mouse, a touch and the keyboard, in both acts.
- Changeovers in a tab left open. Use switchover.mjs, plus your own screenshots before and after each one:
  - 2026-12-26T23:59:50Z: the Santa hat becomes the party hat, the bauble favicon goes and the garland changes. Nothing is duplicated or left behind.
  - 2027-01-01T13:59:50Z: everything festive in the header disappears at 14:00, the normal favicon stays, and the html classes that the layer adds are removed.
- phase4-a11y.mjs passes on / and /menu in both acts.

WHEN YOU'RE DONE
- Commit on festive-2026-ny-header. Don't merge it into festive-2026; Track C does that.
- In the plan's "Build phases" table, add one line to the Phase 6 row with your commit hash and branch. Don't touch the other rows.
- Report with the screenshots, including your glitter-cap decision. Then stop and wait for the user's approval.
- Don't remove the worktree. Whoever removes it later must first unlink the puppeteer-core junction with:
  cmd /c rmdir "C:\dev\ohh-la-la-festive-ny-header\node_modules\puppeteer-core"
  Deleting the folder while the junction is still there can delete the outer repo's puppeteer-core.
````

---

## Track C: New Year act and wrap-up (Phase 6)

````text
You are building the last part of the Ooh La La Christmas & New Year 2026 theme: Phase 6, the New Year act and the wrap-up. Start only if the user has approved Phases 2, 3, 4 and 5.

Read these first:
1. _project/docs/festive-2026-agent-prompts.md: the "Shared brief" section, and the Track A and Track B prompts, so you know what they built and where.
2. _project/docs/christmas-newyear-2026-plan.md, especially "Act 2, New Year", "Guardrails" and "Verification".
3. The git log of the branches festive-2026 and festive-2026-header.

WHERE YOU WORK
- In ohh-la-la-temp/, on branch festive-2026.
- Ports: 5181 for the dev server, 3030 for the built site.

STEP 1: BRING THE TRACKS TOGETHER
- Merge festive-2026-header into festive-2026 locally. Resolve any conflicts, then rebuild.
- Retake the Christmas screenshots to confirm the two tracks work together. In particular, the hero's snow must build the header's snow cap.
- Ask the user before you remove the worktree at C:/dev/ohh-la-la-festive-header.

STEP 2: THE NEW YEAR ACT (27 Dec 00:00 to 1 Jan 14:00), as in the plan
- Header:
  - The Santa hat becomes a gold party hat.
  - The ribbon turns champagne.
- Hero pill:
  - "✨ Add a little sparkle" sets off gold confetti and a firework.
  - Then "Let it glitter" and "Stop the glitter": a slow drift of gold glitter in place of snow.
  - Decide whether the glitter builds the header cap, and say what you chose.
- Fireworks: tapping anywhere on the photo launches a firework from that spot. Cap the particle count.
- The chip:
  - It becomes the countdown "2027 in 4d 06h 12m".
  - From 31 Dec 23:59:50 it counts down from 10, then a 20-second fireworks show plays for anyone on the page.
  - From 1 Jan 00:00 to 14:00 it reads "Happy New Year 2027", with one gold confetti burst on arrival.
- The e-card becomes "Happy New Year 2027".
- The cracker: keep it unless it looks out of place, and say what you chose.
- heroFx.ts already has code for the fireworks, the confetti and the midnight show. Review it before you use it.
- Check every changeover in a tab left open:
  - 26 Dec 23:59:50: the switch to New Year
  - 31 Dec 23:59:50: the countdown and the show
  - 1 Jan 13:59:50: everything switches off. The layers unmount, the normal favicon comes back, the html class goes and the hero shows the mural again.
- Report after Step 2, then stop and wait for approval.

STEP 3: FULL VERIFICATION (the plan's "Verification" list)
- Screenshots at 1440 and 390 of every state: Christmas, New Year, the morning of 1 Jan, and after the end.
- After the end (fake clock 2027-01-01T14:00:05Z), compare with the live site, using shots/live-now-1440.png and shots/live-now-390.png:
  - On desktop, it must be pixel-identical.
  - On phones, a sub-pixel text shift is expected. It comes from the permanent hero-height rounding added in Phase 1.
- Also check:
  - reduced motion and Save-Data
  - keyboard and screen reader
  - touch scrolling
  - CPU idle when off screen
  - phase4-a11y.mjs
  - LCP and CLS against the Phase 1 baseline
  - the chip text on 23, 24, 25, 26 and 29 Dec

STEP 4: WRITE ohh-la-la-temp/FESTIVE-REVERT.md
- Option 1, switch off: set SEASONAL_FESTIVE = false in config.ts, rebuild, deploy.
- Option 2, clean removal:
  - List every marked FESTIVE 2026 block, every festive file, and which parts of the build scripts to remove.
  - Keep the phone hero-height rounding in src/index.css. It sits outside the festive block on purpose, because it fixes an LCP problem the live site already has.
- Tag the state before the theme with git tag pre-festive-2026 60711ce (the inner main from before the theme). Ask the user first.

STEP 5: DEPLOY PREP (no deploy)
- FESTIVE_START is currently 28 Nov 2026 00:00 UTC. Ask the user for the go-live date, and set it.
- festive-2026 is based on the inner main branch. In the inner repo, run git log main..private-hire-polish. Ask the user whether those private-hire changes are live, and whether they should be included before deploying.
- Write down the exact deploy steps and the checks to run after deploying. The deploy steps are: build, copy dist to the outer root on an outer branch, commit, and push only when the user says so.
- Don't copy anything, commit in the outer repo or push until the user explicitly says so.

After each step, report with screenshots, then stop and wait for approval.
````
