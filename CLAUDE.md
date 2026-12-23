# CLAUDE.md — Frontend Website Rules

## Always Do First
- Check `brand-assets/` (web-ready) and `_project/source-media/` (originals) before writing any frontend code. Use whatever is there — logos, colors, images. No placeholders where real assets exist.

## Folder Layout
- Repo root = the live site (deployed to Hostinger as-is). Built from `ohh-la-la-temp/` (React source, separate repo) — copy its `dist/` to the root.
- `_project/` = internal files, blocked from the web by `.htaccess`: `docs/`, `drafts/`, `scripts/` (one-off Puppeteer scripts), `source-media/` (original photos, video, PDFs, reference shots).
- `serve.mjs` and `screenshot.mjs` stay at the root.

## GitHub & Deployment
- **Never commit or push to `main`.** It is the live site: Hostinger deploys every push to `main`, and GitHub only accepts merged pull requests there.
- Work in the HQ clone (`C:\dev\laara-hq\clients\ooh-la-la`) on a `laara/<short-task-name>` branch, and open a pull request as HQ's site-change skill describes (HQ `CLAUDE.md`, rule 1).
- Only LAARA's Head of Ops merges, and only after QA has passed the change and Cuneyt has said to put it live.
- **IndexNow (Bing and others, not Google):** `.github/workflows/indexnow.yml` runs `_project/scripts/indexnow.mjs` on every push to main that changes a root `.html` file or `sitemap.xml`, and submits the changed sitemap pages once Hostinger serves them. The key file `1aa01c6461bec5f766bc45f6ea8a466e.txt` must stay at the root (its source copy is in `ohh-la-la-temp/public/`). Manual full submit: Actions tab → IndexNow → Run workflow. `INDEXNOW_DRY_RUN=1` only prints the list.

## Dev Server
- Serve at `http://localhost:3000` via `node serve.mjs` (background). Never screenshot `file:///`.
- Do not start a second instance if already running.

## Screenshots
- `node screenshot.mjs http://localhost:3000` — saves to `./temporary screenshots/screenshot-N.png`
- Optional label: `node screenshot.mjs http://localhost:3000 label`
- Chrome: `C:/Program Files/Google/Chrome/Application/chrome.exe` — `puppeteer-core` is in `node_modules/`
- After each screenshot, read the PNG with the Read tool and compare against reference
- **Always take desktop (1440px) and mobile (390px) screenshots per pass.** Both must look correct.
- Be specific when comparing: pixel values, exact hex colors, spacing, border-radius, shadows

## Reference Images
- Match layout, spacing, typography, and color exactly. Use placeholder content only where no real content exists.
- Do not improve or add to the design. Minimum 2 comparison rounds — stop only when no visible differences remain.

## Output Defaults
- Single `index.html`, all styles inline, mobile-first responsive
- Tailwind via CDN with a config block for custom tokens — no arbitrary values when a token works:
  ```html
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: { extend: { colors: { brand: {} }, fontFamily: { display: [], body: [] }, spacing: {} } }
    }
  </script>
  ```
- Placeholder images: `https://placehold.co/WIDTHxHEIGHT`
- Required `<head>` tags every page:
  ```html
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Page Title</title>
  <meta name="description" content="..." />
  <meta property="og:title" content="..." />
  <meta property="og:description" content="..." />
  <meta property="og:type" content="website" />
  ```

## Design Guardrails
- **Colors:** No default Tailwind palette (indigo-500, blue-600, etc.). Derive from brand color.
- **Typography:** Different fonts for headings vs body. Tight tracking (`-0.03em`) on large headings, `line-height: 1.7` on body.
- **Shadows:** Layered, color-tinted, low opacity — never flat `shadow-md`.
- **Gradients:** Multiple radial layers. Add SVG noise grain for depth.
- **Animations:** `transform` and `opacity` only. No `transition-all`. Spring-style easing.
- **Interactive states:** Every clickable element: hover, focus-visible, and active. No exceptions.
- **Images:** Gradient overlay (`bg-gradient-to-t from-black/60`) + `mix-blend-multiply` color layer.
- **Depth:** Base → elevated → floating layering system — surfaces don't all sit at the same z-plane.
- **Scroll reveals:** `IntersectionObserver` on `opacity` + `translateY`. Never trigger on page load.

## Accessibility
- WCAG AA contrast. Semantic HTML (`<nav>`, `<main>`, `<button>` — never `<div>` for clicks). Descriptive `alt` on all images. Visible focus rings (`focus-visible:ring-2`). 44×44px minimum touch targets on mobile.
