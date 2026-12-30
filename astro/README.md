# Wombat marketing site — Astro

This folder is the Astro marketing site. It serves all 514 original Jekyll
URLs across eight locales (`en`, `de`, `fr`, `nl`, `es`, `it`, `pl`, `pt`),
plus 8 new German persona/contributor pages — 522 URLs in total.

The Antora documentation under `/docs/` is **not** built or touched here.
See [Deployment](#deployment) for how the two outputs combine.

## Status

| Item | State |
| --- | --- |
| Original Jekyll URLs | 514 / 514 served |
| New German pages | 8 (`/de/for/*`, `/de/contributors/*`) |
| Built pages | 522 |
| Body text / links / title / description parity vs Jekyll | 0 differences |
| Cutover | Done: `npm run verify:golden` passes (0 missing, 0 differences) |
| Jekyll tree | Removed in Phase 7 cleanup |

### Golden baseline (frozen Jekyll reference)

`astro/tests/golden/` contains the frozen comparison data: 514 HTML URLs,
454 sitemap URLs, 10 feed entries, 50 redirects, and per-page title,
description, `<main>` text and body links.

```bash
# regression gate (strict)
npm run verify:routes  # durable 514-URL contract
npm run verify:golden
npm run verify:build   # feed + redirects

# progress mode during a large change (allows known gaps)
npm run verify:golden -- --allow-missing

# after an intentional SEO/metadata change, refresh only title+description
# for pages whose <main> text and body links are unchanged
npm run golden:sync-meta
npm run verify:seo
```

The snapshot is frozen; re-running the legacy snapshot script is not part of the
normal workflow. The 8 new German pages are listed as expected extras in
`tests/golden/allowlist.json`; intentional differences go there with a comment.
Title and description fields were refreshed deliberately for SEO (brand-suffix
deduplication, clean truncation, staff profiles); `<main>` text and body links
remain the Jekyll reference.

### Migration progress

- Phase 0 (golden baseline) and Phase 1 (route registry) are done.
- Phase 2 (cloud + compliance) is done: 74 URLs, 0 golden differences.
- Phase 3 (personas, contributors, trust, sovereignty, Swiss market,
  newsletter, brand) is done: 26 URLs, including 8 new German translations
  (`/de/for/*`, `/de/contributors/*`). Golden: 36 missing / 0 differences.
- Phase 4 (posts, blog index/categories/archives, staff, feed, sitemap) is done:
  32 URLs; Atom feed has 10 entries and the sitemap has the 448 indexable registry URLs (redirect aliases and noindex pages excluded).
  Golden: 4 missing / 0 differences.
- Phase 5 (control room, scorecard) is done: 4 URLs, vanilla app bodies wrapped
  in the Astro layout with per-locale JSON config and scripts.
- **Migration complete:** strict `verify:golden` reports 0 missing and
  0 differences for all 514 Jekyll URLs; 8 new German persona/contributor pages
  are expected extras (522 total). Deployment cutover (Phase 6) and the
  Jekyll cleanup (Phase 7) are done.
- `src/routes/registry.ts` merges the 47 legacy routes, the 10
  registry-generated redirects (`/pillars/`, `/wafpass/scorecard/` in each
  locale), and the enabled component/content routes. Enabled groups/ids: cloud,
  compliance, personas, contributors, blog, trust, sovereignty, swiss-market,
  newsletter, brand; posts and staff are content routes.
- Blog: `src/components/blog/{BlogCard,PostPage,BlogIndex,BlogCategory,CategoryArchive}.astro`,
  data in `src/data/posts.json` (metadata + rendered article bodies),
  `src/pages/feed.xml.ts` and `src/pages/sitemap.xml.ts`.
- Staff: page bodies in `src/data/staff-pages.json`, rendered through the shared
  layout with the extracted profile content.
- Cloud components: `src/components/cloud/{CloudHub,CloudProvider,CloudCoverage,CloudMethodology,CloudMap}.astro`,
  backed by `src/data/clouds.ts` and the JSON converted from `content-source/data/*.yml`.
- Compliance components: `src/components/compliance/{ComplianceHub,RegulationPage}.astro`,
  backed by `src/data/compliance.ts`.
- Persona/contributor/bespoke components live under `src/components/personas`,
  `src/components/contributors` and `src/components/bespoke`.
- Shared hub pieces: `src/components/hub/{HubBreadcrumb,ProviderDataDisclaimer,HubReveal}.astro`.
- `src/data/migration-manifest.json` is now 0 URLs (kept as the migration record).
- `scripts/legacy/` holds the Jekyll migration tools; they are not part of the
  build or CI.

## Quick start

```bash
cd astro
npm install
npm run dev        # http://localhost:4321
npm run build      # -> astro/dist
npm run check      # astro check (TypeScript strict)
npm test           # Vitest unit suite
npm run test:coverage
npm run verify:routes  # durable 514-URL contract
npm run verify:golden
npm run verify:build   # feed + redirects
npm run smoke      # needs a server, see below
```

`npm run build` is self-contained: styles, data and assets are vendored under
`src/styles`, `src/data` and `public/`.

Smoke and accessibility tests:

```bash
python3 -m http.server 4010 -d dist &
BASE_URL=http://127.0.0.1:4010 npm run smoke
cd .. && BASE_URL=http://127.0.0.1:4010 npm run test:a11y
```

The accessibility gate uses axe-core (WCAG 2.1 A/AA) on representative pages,
light/dark themes, desktop and mobile.

From the repository root, Playwright Test covers Chromium, Firefox and WebKit:

```bash
npm run test:cross-browser
npm run test:visual              # platform-specific baselines
npm run test:visual:update       # regenerate baselines on the current OS
```

The Playwright config starts `tests/serve.mjs` automatically, so no separate
server is needed for these runs. Baselines live under
`tests/browser/__screenshots__/visual-<platform>/`; regenerate the Linux set with
the `mcr.microsoft.com/playwright:v1.66.1-noble` container before changing
snapshots.

## Architecture

```
astro/
├─ astro.config.mjs        static output, i18n locales, vendored Sass load path
├─ src/
│  ├─ pages/[...path].astro  catch-all: one static path per route × locale
│  ├─ layouts/Layout.astro   <html lang>, SEO, hreflang, header/footer/consent
│  ├─ components/            Header, Footer, LangSwitch, CookieConsent,
│  │                         ChristmasIntro, RedirectDocument, icons
│  ├─ i18n/
│  │  ├─ en.ts               canonical dictionary (from content-source/data/i18n.yml)
│  │  ├─ de.ts … pt.ts       each satisfies `Dictionary`
│  │  ├─ index.ts            useTranslations(lang)
│  │  ├─ routes.ts           route id -> per-locale URL + per-locale metadata
│  │  └─ ui.ts               flags, OG locales, switcher labels, body-class refs
│  ├─ data/                  generated navigation, footer, advent, pillars, conferences
│  ├─ content/routes/<ref>/
│  │  ├─ template.html       ONE visual template shared by all aligning locales
│  │  ├─ <lang>.json         named strings, scripts, metadata for that locale
│  │  └─ template.<lang>.html  only when that locale's markup genuinely differs
│  ├─ lib/nav.ts             localized href resolution + active state
│  ├─ lib/language-switch.ts language menu + English fallback rules
│  └─ styles/screen.scss     entry; imports src/styles/_sass (vendored)
├─ tests/unit/               Vitest tests for lib, routes and data
├─ vitest.config.ts          unit-test and coverage configuration
└─ scripts/
   ├─ copy-public.mjs        relocates 404 directories to 404.html
   ├─ verify-golden.mjs      frozen-baseline regression gate
   ├─ verify-seo.mjs         OG/Twitter/canonical/JSON-LD completeness gate
   ├─ verify-routes.mjs       durable legacy URL, redirect and page-shell contract
   ├─ verify-build.mjs       Atom feed + redirect target contracts
   ├─ sync-golden-meta.mjs   title/description refresh after intentional SEO edits
   ├─ smoke.mjs              Playwright checks on all page families
   └─ legacy/                archived Jekyll migration tools (not run in CI)
```

### Page model

Every logical page has a `ref` in the Jekyll front matter (e.g. `about`,
`security`). `routes.ts` maps each ref to the URL used by each locale, because
slugs differ (`/pillars/security/` ↔ `/de/pillars/security/`, `/conferences/` ↔
`/de/konferenzen/`). The catch-all page generates every ref × locale from that
table, so language switching always lands on the equivalent page and falls back
to the target home only when that page does not exist.

`template.html` contains the shared markup with `@@I18N:<key>@@` markers. Each
`<lang>.json` supplies the values:

```json
{
  "values": {
    "h1.wf6-hero__title:text#1": "Die Zukunft der Cloud-Architektur beginnt heute.",
    "a.wf6-btn:attr-href#1": "/de/saeulen/"
  }
}
```

Keys are stable and descriptive: element + id/first class + slot kind
(`:text`, `:attr-href`, `:attr-alt`, …) + occurrence. They are derived from the
markup, not from the translated text, so editing copy does not rename keys.

### Styles and assets

`src/styles/screen.scss` imports the vendored `_sass` partials through Vite's
Sass load path. The visual design is the same CSS as the Jekyll site. Images,
assets, downloads and badges live under `public/` and are served directly by
Astro in dev and copied into `dist/` on build.

### JavaScript

The existing `assets/js/main.js`, `lucide-subset.js`, `code-window.js`,
`christmas-intro.js` and page-level scripts are loaded to preserve behaviour
(theme, mobile menu, language menu, consent, lightbox, advent). This is not yet
the "zero JS by default" end state: the next step is to convert those widgets to
small Astro islands and drop `main.js`.

## Editing copy

1. Find the route under `src/content/routes/<ref>/`.
2. Edit the value for the key in `<lang>.json`. The key names the element, so
   `h1.wf6-hero__title:text#1` is the hero `<h1>`.
3. Run `npm run build`.

If you change the **markup**, edit the route template directly or replace the
route with a hand-written Astro component. The legacy extractor under
`astro/scripts/legacy/` is not required and not run in CI.

Translation completeness: `de` is complete. `fr`, `nl`, `es`, `it`, `pl` and
`pt` fall back to English for 23 UI keys (cookie dialog and translation-report
strings); the fallback list is in `src/i18n/translation-fallbacks.json`.

## Adding a language

1. Add the locale code to `LOCALES` in `src/i18n/routes.ts` and
   `i18n.locales` in `astro.config.mjs`.
2. Add `src/i18n/<lang>.ts` (checked against `Dictionary`) and any page-family
   copy.
3. Add `src/content/routes/<ref>/<lang>.json` and the localized URL in the
   route registry.
4. `npm run build`.

`de` is enforced against the English dictionary type at compile time; the same
check applies to every locale through `const _check: Dictionary = <locale>`.

## Deployment

Docs are Antora output in `_site/docs` (`antora-playbook.yml`, `output.dir:
./_site/docs`). Astro never emits `/docs`, so there is no route collision and no
reverse proxy is required for a merged static artifact.

Build order for GitHub Pages:

```bash
npm ci                          # root: Antora + checks
npm --prefix astro ci
npm --prefix astro run build    # -> astro/dist
npm --prefix astro run check
npm --prefix astro run verify:routes
npm --prefix astro run verify:golden
npm --prefix astro run verify:seo
npm --prefix astro run verify:build
npx antora antora-playbook.yml  # -> _site/docs
mkdir -p astro/dist/docs
cp -R _site/docs/. astro/dist/docs/
# upload astro/dist as the Pages artifact
```

`.github/workflows/deploy-pages.yml` does exactly this on every push to `main`.
The canonical host is the apex domain `https://wombat-gov.dev` (see `CNAME`);
canonical, Open Graph, JSON-LD, robots, sitemap, feed and installer URLs must
not use `www`. `live-checks.yml` verifies this after deployment.
The old `jekyll-gh-pages.yml` workflow was removed with the Jekyll tree; rollback
is via git history / the pre-cleanup tag. `site-checks.yml` runs static, browser and Antora docs jobs in parallel. Static checks cover
`astro check`, `verify:golden`, `verify:seo`, `verify:build`, link/HTML checks
and Vitest coverage. Browser checks cover smoke, axe accessibility,
cross-browser journeys and visual snapshots.

Rules that matter:

- `astro/dist/404.html` is produced by post-build renaming; locale 404s are at
  `/<lang>/404.html`.
- URLs are directory-style with trailing slashes, matching the current site.
- `_config.yml` excludes `astro` so a Jekyll build cannot publish the Astro
  sources.
- The Antora version comes from the framework branches in the playbook. The
  current build produces `/docs/wafpp/1.1.0-en/` and `1.1.0-de/`; always fetch
  the content branches (`antora generate … --fetch`) so a stale cache cannot
  pin an old nav.
- If you prefer a reverse proxy instead of a merged artifact: send `/docs/*` to
  Antora and everything else to `astro/dist`; the path spaces do not overlap.

## Cutover checklist

- [x] All 514 Jekyll URLs served by Astro, plus 8 new German translations.
- [x] Strict `verify:golden`: 0 missing, 0 differences.
- [x] `site-checks.yml` switched to `astro/dist`.
- [x] Feed and sitemap generated by Astro endpoints (10 entries; 448 URLs).
- [x] New `deploy-pages.yml`; old Jekyll workflow removed.
- [x] Vendor `_sass`/assets/`_data`, delete Jekyll sources, update
      `AGENTS.md`/`Taskfile.yml`/contributor-rank paths (Phase 7).
- [ ] Soak the deployment for one week.
- [ ] Optional follow-up: componentize the 47 extracted routes, the staff
      profile layout, and the two app wrappers.

## Known gaps

- 92 locale templates are locale-specific because the English page contains
  sections/buttons that translations do not. This is upstream content drift,
  not a template bug; the extraction keeps both versions exact.
- `assets/images/hero-bg.jpg` is referenced by the existing CSS but missing from
  the repository (pre-existing).
- Staff pages and the two apps use rendered bodies wrapped in the Astro layout;
  they are parity-clean but not yet hand-ported components.
- The Antora build emits upstream Asciidoctor nav warnings and the docs version
  is 1.1.0 from the current framework branches; both predate this migration.
