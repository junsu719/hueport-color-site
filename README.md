# HuePort Color Site

Programmatic-SEO static site (color reference pages + free tools) driving organic search traffic
to HuePort's app store listing. Full spec: `hueport-color-seo-site-spec.md`. Decisions made during
implementation: `DECISIONS.md`.

## Requirements

- Node.js LTS (see `.nvmrc`) — install via `nvm install --lts` if you don't already have it.
- Develop and build **inside WSL2 Ubuntu**, not native Windows (see `CLAUDE.md` for why).

## Build

```bash
npm install
npm run build
```

This runs, in order:
1. `scripts/prepare-data.mjs` — reads `color-name-list`'s curated `bestof` dataset (~4,945 colors),
   computes every derived value, and writes sharded JSON to `data/colors/` (gitignored, regenerated
   every build).
2. `astro build` — outputs the static site to **`dist/`** (color pages, A–Z index, tools, app page,
   homepage, sitemap, robots.txt — ~4,978 pages total).
3. `scripts/validate-build.mjs` — fails the build (non-zero exit code) if the page count, sample
   page content (CTA/UTM links, breadcrumb JSON-LD), or required static files don't match Phase 1's
   acceptance criteria.

**Output directory for Cloudflare Pages: `dist`**
**Build command for Cloudflare Pages: `npm run build`**

## Local development

```bash
npm run dev
```

Serves at `http://localhost:4321`.

## Tests

```bash
npm test
```

Runs Vitest against `src/lib/*.ts` (color math, slug generation, UTM links, text-variant rotation).

## Site structure

- `/` — homepage with client-side color search + featured colors
- `/color/[slug]/` — one page per color (values, harmonies, tints/shades, code snippets, nearest colors)
- `/colors/` — A–Z overview, links into `/colors/[letter]/`
- `/colors/[letter]/` — all colors starting with that letter
- `/tools/`, `/tools/hex-to-rgb/`, `/tools/color-picker/` — free browser-based tools
- `/app/` — HuePort app landing page (FAQ + Play Store link)

Every page shares one `Header` (logo + Tools/Colors/Get the App nav, in `src/layouts/Base.astro`).
Color and tool pages additionally render a `Breadcrumb` (with BreadcrumbList JSON-LD).

## Deploying

Cloudflare Pages is connected to the GitHub repo (build command `npm run build`, output directory
`dist`). **Pushing to `main`, including merging a PR on GitHub, deploys to production**
(https://hueport-color-site.pages.dev). Other branches only get preview deployments. No `wrangler`
upload and no Cloudflare API token is needed; don't create or store one.

The full rules are in `CLAUDE.md` (`AGENTS.md` for Codex). In short:

- **Approval:** an agent may deploy only after Jun says 「確認」 or 「上線」, and only for that change.
  It never decides to deploy on its own.
- **Before pushing `main`** (on the merged result): `npm run build` succeeds, `npm test` passes, and
  `dist/index.html` still has the `google-site-verification` meta tag.
- **After deploying:** wait for the `Cloudflare Pages` check run, then check that the home page, a
  letter page and a color page return 200 with the right `<title>`, that unknown URLs such as
  `/colors/l/` and `/abc/` return 404, and that the home page still has the verification tag. Report
  the results.
- **If something breaks:** tell Jun immediately and explain the rollback; don't roll back without
  Jun's agreement. In the Cloudflare dashboard: Workers & Pages → `hueport-color-site` →
  Deployments → previous successful production deployment → ⋯ → "Rollback to this deployment".
  This doesn't change `main`, so also `git revert` the bad commit (`-m 1` for a merge commit) and
  push, or the next push deploys it again.

If the domain changes, update `site:` in `astro.config.mjs` and the `Sitemap:` line in
`public/robots.txt`. Submit `/sitemap-index.xml` in Google Search Console manually.

## Post-launch checkpoints (operational — track manually, not code)

- **Week 6–8:** if Search Console indexed pages < 1,000 → stop and debug (sitemap, content
  quality) rather than continuing to wait — that's a technical-problem signal, not normal SEO lag.
- **Month 6:** if indexed pages < 5,000 or organic clicks < 500/month → do not proceed to Phase 2
  (full 30k-page scale-up). The site itself is never taken down regardless of these numbers.

## Phase 2 (not built yet, tracked in the spec)

- Migrate to Cloudflare Workers Static Assets (100k file limit) to support the full ~31,912-color
  dataset (Cloudflare Pages alone caps at 20,000 files).
- Recompute nearest-neighbor "similar colors" against the full dataset (Phase 1 only searches
  within the 4,945-color subset it actually published — see `DECISIONS.md` #3).
- Remaining 5 tool pages, `/palette/` pages, dynamic per-color OG images.
