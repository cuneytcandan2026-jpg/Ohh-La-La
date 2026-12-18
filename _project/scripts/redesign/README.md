# Redesign test scripts (Nov 2026)

Run from this folder with Node; they use puppeteer-core from the outer repo and Chrome at
`C:/Program Files/Google/Chrome/Application/chrome.exe`. Screenshots go to `shots/`, diffs to `diff/`
(PNGs are git-ignored).

Serve two builds first (background):
- Baseline (pre-redesign build, inner commit 8e7b8e0): `DIST=../../redesign-baseline PORT=3021 node serve-dir.mjs`
- Current build: `DIST="../../../ohh-la-la-temp/dist" PORT=3020 node serve-dir.mjs`

| Script | Usage |
|---|---|
| phdiff.mjs | `node phdiff.mjs http://127.0.0.1:3021 http://127.0.0.1:3020 /private-hire ph` — pixel diff at 360/390/768/1440. Git Bash: prefix `MSYS_NO_PATHCONV=1` or the path gets mangled. Accepted noise: ≤ ~900 px at 768 and a few px at 1440 (rotated photo / table plan, ≤30 per channel). |
| diffboxes.mjs | `node diffboxes.mjs diff/ph-768-A.png diff/ph-768-B.png diff/crop.png` — where the changed pixels are, plus a before/after crop |
| audit.mjs | `node audit.mjs <url> <width> <name> <slices>` — viewport slices + overflow, small targets, tiny text, section heights. `FIRST=1` keeps the cookie banner and coffee-card prompt |
| perf.mjs | `node perf.mjs <url>` — throttled LCP/FCP/CLS + KB by type (local, uncompressed: compare builds, don't quote as live figures) |
| consent.mjs | `node consent.mjs http://127.0.0.1:3020` — GTM/GA/Maps requests before and after Accept/Reject |
| maptest.mjs | Visit-section map: hidden before consent, live after Accept |
| deeplink.mjs | /menu#category deep links and other pages with the new chrome |
| phase3.mjs | `node phase3.mjs http://127.0.0.1:3020 http://127.0.0.1:3051` — menu sheet/search/filters/deep links, gallery lightbox, /book against the mock booking API, modal + message form, booking fallback. Web3Forms and script.google.com are intercepted, so nothing real is sent. Needs the mock: `MOCK_PORT=3051 node booking-backend/tests/mock-api.mjs` from ohh-la-la-temp |
| phase4-a11y.mjs | `node phase4-a11y.mjs http://127.0.0.1:3020 [route]` — names, alt, ids, headings, landmarks, overflow, tiny text, 44px targets, contrast, then Tab / Shift+Tab at 390 and 1440 (focus indicator, focus obscured by fixed bars). Also a first-visit run with the cookie banner and coffee-card invitation. Details in `shots/p4-a11y.json`. `TABWAIT=ms` slows the Tab loop. |
| phase4-booking.mjs | `node phase4-booking.mjs http://127.0.0.1:3020 http://127.0.0.1:3051 "<manage link from the mock>"` — slot taken, rate limited, server error, booked-without-email, API-down fallback, manage + cancel. Mock only. |
| phase4-links.mjs | `node phase4-links.mjs http://127.0.0.1:3020 [mock tap URL]` — every rendered link at 390/1440: internal paths, #hash targets, `target=_blank` + noopener, .htaccess redirect targets, coffee-card links. `/menu#<category>` in another group and the legacy `/private-hire#…` links are flagged by the static check but work (see Phase 4 notes). |
