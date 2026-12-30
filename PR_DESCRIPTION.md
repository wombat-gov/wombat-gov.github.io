## Summary

Migrates the `wombat-gov.dev` marketing site from Jekyll to Astro while leaving the Antora documentation system and `/docs` routes untouched.

The migration preserves all existing marketing URLs and content, adds German coverage for the previously English-only persona and contributor pages, and completes a full SEO/social-sharing pass across the site.

## What changed

### Astro marketing site

- Replaced the Jekyll marketing build with a static Astro site in `astro/`.
- Added a typed route registry covering legacy routes, component pages, blog posts, staff profiles and redirects.
- Migrated all 514 Jekyll marketing URLs and added 8 German pages, for **522 total pages**.
- Componentized cloud provider pages, compliance hubs, personas, contributors, trust, sovereignty, Swiss market, newsletter, brand, blog, staff and app wrappers.
- Kept the visual design, navigation, dark mode, cookie consent and existing interactive widgets.
- Restored the Jekyll language-switcher behavior: all eight flags are always shown; pages without a translation link to the English equivalent.
- Persisted the chosen language: after selecting Polish (for example) on an English fallback page, the next page that has a Polish translation is opened in Polish automatically.
- Moved all marketing styles, images, fonts, scripts, badges and downloads into `astro/`.
- Removed the Jekyll sources, layouts, plugins, posts and root marketing assets.
- The `docs/` submodule, Antora playbooks and docs routes were not modified.

### SEO and social sharing

- Added complete Open Graph metadata for every indexable page:
  `og:type`, title, description, URL, image, secure URL, image type, width, height, alt, site name, locale and alternate locales.
- Added Twitter/X cards with automatic `summary` vs `summary_large_image` selection.
- Added `article:*` metadata for blog posts and `profile:*` metadata for staff pages.
- Added canonical URLs, `hreflang` alternates, `x-default`, RSS discovery and explicit robots directives.
- Added JSON-LD graphs for `Organization`, `WebSite`, page types, `Article`, `Person`, `WebApplication` and breadcrumbs.
- Wired per-page social images:
  - 25 cloud providers in EN and DE
  - 8 pillars in EN and DE
  - brand, control room, scorecard, install/action, compliance and governance pages
  - local staff portraits
  - 1200×630 crops for oversized screenshots
- Fixed duplicate `Wombat · Wombat` titles.
- Replaced mid-word description truncation with clean word-boundary truncation.
- Staff pages now use real names, roles and bios instead of the generic site title/description.

### Security / CodeQL

- Reworked HTML entity decoding to a single pass so decoded output is never re-scanned for another entity.
- Fixed script-tag and comment stripping in the archived migration scripts so they handle `</script >` and unclosed tags.
- Removed the configured API-key environment variable name from the newsletter error output.
- Addressed the 20 CodeQL high-severity alerts reported on the PR.
- CodeQL default setup still needs **Ruby removed from its language list** in repository settings; there is no Ruby source left after the Jekyll removal.

### Robots and sitemap fixes

- Replaced the Jekyll `robots.txt` that was serving front matter and an unrendered `{{ site.url }}`.
- Sitemap now derives from the route registry, excludes redirect aliases and noindex pages, and includes previously missing `/wombat/` and `/de/wombat/`.
- Sitemap: **448 indexable URLs**.
- Feed: **10 entries**.
- Redirects preserved.

### CI and deployment

- `deploy-pages.yml` now builds Astro, runs type checking, golden parity and SEO checks, then builds Antora and deploys the merged artifact.
- `site-checks.yml` runs Astro check, golden parity, SEO validation, link/HTML checks and Playwright smoke tests.
- `contributor-ranks.yml` paths updated for Astro; fixed a broken shell line in the PR body generation.
- Removed the old `jekyll-gh-pages.yml` workflow.
- Added `npm run verify:seo` as a permanent gate.
- Added `npm run verify:build` for Atom feed structure, entry URLs, redirect targets, canonicals and redirect cycles.
- Added `npm run verify:routes`, a durable 514-URL contract that can outlive the migration text baseline.
- Normalized every canonical, Open Graph, JSON-LD, sitemap, feed, installer and docs URL to the apex domain `https://wombat-gov.dev`.
- Added a post-deploy live gate for canonical host, redirects, feed, sitemap, docs, installers and security.txt.
- Ported the remaining useful checks from the dead Jekyll-era smoke runner and removed it.
- Normalized remaining product-page identifiers to `wombat-core`, `wombat-server`, `wombat-dashboard`, `wombat-action` and `wombat-mcp`.
- Removed stale Jekyll `security.txt` leftovers and refreshed `.github/CODEOWNERS` for the Astro tree.
- Documented the golden baseline retirement criteria in `astro/tests/golden/README.md`.
- Corrected marketing links to the real Antora pillar URLs and added a merged-artifact link check after the docs build.
- Added `npm run golden:sync-meta` for deliberate title/description changes.
- Added a Vitest unit layer for routing, language fallback, SEO, structured data, image handling, posts, dates and sitemap logic.
- `site-checks.yml` and `deploy-pages.yml` now run the unit suite; coverage thresholds cover `src/lib`, `src/routes` and `src/data`.
- Added an axe-core accessibility gate for representative pages, light/dark themes, desktop and mobile.
- Added Playwright Test coverage for Chromium, Firefox and WebKit core journeys.
- Split site checks into parallel static, browser and Antora docs jobs with timeouts and failure artifacts.
- Prevented Dependabot PRs from cancelling each other via a ref-scoped CI concurrency group.
- Added Dependabot guards for TypeScript 7 and Asciidoctor Kroki 2 while their upstream peer ranges are incompatible.
- Added weekly Dependabot updates for root, Astro and GitHub Actions dependencies.
- Added visual snapshots for key pages, themes and viewports, with per-platform baselines.
- Fixed WCAG AA contrast and focusability issues found by the gate on the home, team, community, Swiss-market and scorecard sections.

## Verification

| Check | Command | Result |
| --- | --- | --- |
| Astro type check | `npm --prefix astro run check` | 0 errors, 0 warnings, 0 hints |
| Unit tests | `npm --prefix astro run test:coverage` | 73 tests passed; 90.9% statements / 95.0% lines |
| Astro build | `npm --prefix astro run build` | 522 pages built |
| Route contract | `npm --prefix astro run verify:routes` | 514 legacy URLs, 0 problems |
| Live deployment | `npm run verify:live` | Runs after Pages deploy; pending production rollout |
| Golden parity | `npm --prefix astro run verify:golden` | 0 missing, 0 differences, 8 expected extras |
| SEO / social metadata | `npm --prefix astro run verify:seo` | 522 pages, 0 problems, 0 warnings |
| Feed / redirects | `npm --prefix astro run verify:build` | 10 feed entries, 50 redirects, 0 problems |
| Local links | `SITE_DIR=astro/dist node scripts/check-links.mjs --all` | 522 pages, 0 broken links |
| HTML validation | `SITE_DIR=astro/dist node scripts/check-html.mjs` | 522 pages, no problems |
| Playwright smoke | `BASE_URL=... npm --prefix astro run smoke` | 454/454 checks passed |
| Accessibility (axe) | `BASE_URL=... npm run test:a11y` | 44/44 checks passed |
| Cross-browser | `npm run test:cross-browser` | Chromium + WebKit local; Firefox verified in Linux Playwright container |
| Visual snapshots | `npm run test:visual` | 11 snapshots, darwin and linux baselines verified |

## Review notes

- The raw diff is large mainly because images, fonts and vendored assets moved into `astro/public`.
- Review focus:
  - `astro/src/routes/registry.ts`
  - `astro/src/layouts/Layout.astro`
  - `astro/src/lib/page-meta.ts`
  - `astro/src/lib/structured-data.ts`
  - `astro/src/lib/social-image.ts`
  - `astro/src/pages/[...path].astro`
  - `astro/src/pages/sitemap.xml.ts`
  - `astro/scripts/verify-seo.mjs`
  - `.github/workflows/`
- The golden baseline's title/description fields were intentionally refreshed for SEO. `<main>` text and body links remain the Jekyll reference; the gate confirms 0 text/link differences.
- The 8 German persona/contributor pages are expected extras and are listed in `astro/tests/golden/allowlist.json`.
- French, Dutch, Spanish, Italian, Polish and Portuguese still cover the original 47 core routes only. The language switcher shows all eight flags and falls back to the English page where a translation does not exist, matching the previous Jekyll behavior. No existing translation was removed.
- `docs/` was not modified. Marketing links into `/docs/` were corrected; docs-internal links are not yet gated because the current Antora output still has upstream broken links.
- No production deployment has been run from this branch yet. Merging to `main` triggers the Pages workflow.

## Checklist

- [x] All 514 legacy marketing URLs preserved
- [x] 8 German persona/contributor pages added
- [x] Docs submodule and `/docs` routes untouched
- [x] Golden parity gate passes
- [x] SEO/social metadata gate passes
- [x] Link and HTML checks pass
- [x] Playwright smoke suite passes
- [x] Deploy workflow builds Astro + Antora
- [x] Old Jekyll workflow removed
- [x] CodeQL high-severity findings addressed

🤖 Generated with [Claude Code](https://claude.com/claude-code)
