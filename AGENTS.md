# AGENTS.md — Wombat Astro + Antora Site

## Overview

- **Astro** (`astro/`) builds the public marketing site: home, pillars,
  products, blog, cloud providers, compliance, personas, contributors, trust,
  brand, newsletter, control room, scorecard, 404 and redirects.
- **Antora** builds the technical documentation from the `framework`
  repository into `_site/docs/`.
- **GitHub Pages** deploys `astro/dist/` after merging `_site/docs/` into
  `astro/dist/docs/`.

Eight locales: `en` (default, root), `de`, `fr`, `nl`, `es`, `it`, `pl`, `pt`.
German and English cover every marketing page; the other six cover the core
47 routes.

## Commands

```bash
npm ci
npm --prefix astro ci

npm --prefix astro run dev          # dev server
npm --prefix astro run build        # -> astro/dist
npm --prefix astro run check        # astro check
npm --prefix astro run verify:golden
npm --prefix astro run verify:seo   # OG/Twitter/JSON-LD completeness
npm --prefix astro run smoke        # Playwright, needs BASE_URL
```

Documentation:

```bash
npm run docs:build        # remote framework branches
npm run docs:build:local  # ../framework and ../framework-en
```

Combined:

```bash
task site:build
task site:serve
```

Validation from the repository root:

```bash
SITE_DIR=astro/dist node scripts/check-links.mjs --all
SITE_DIR=astro/dist node scripts/check-html.mjs
```

## Structure

```
astro/
  src/pages/[...path].astro      route registry -> static paths
  src/routes/registry.ts         legacy + component + post/staff routes
  src/layouts/Layout.astro       head, SEO, header/footer/consent
  src/components/                cloud, compliance, personas, contributors,
                                 bespoke, blog, apps, hub
  src/content/routes/<ref>/      extracted template + named-key locale JSON
  src/i18n/                      typed dictionaries and route table
  src/data/                      generated JSON data modules
  src/styles/screen.scss         entry; imports vendored _sass
  public/                        images, assets, downloads, badges, CNAME
  tests/golden/                  frozen Jekyll parity baseline
  scripts/                       build helpers; legacy/ holds migration-only tools
content-source/data/             original YAML data sources
docs/                            Antora docs submodule (do not edit casually)
```

## Conventions

- Do not add user-facing strings inline in components; add them to the
  typed dictionaries in `src/i18n/` or the page-family components.
- Keep URLs exactly as they are; localized slugs live in
  `src/routes/registry.ts` / `src/i18n/routes.ts`.
- Every route change must keep `npm --prefix astro run verify:golden` at
  0 missing / 0 differences for the 514-URL baseline.
- German and English must be available for every marketing route. The 8
  German persona/contributor pages are intentional additions beyond Jekyll.
- `astro/public/` is the only source for static assets; do not reintroduce
  root-level `images/`, `assets/`, `_sass/` or `_data/`.
- `docs/` is a submodule and Antora's source of truth; do not move or edit it.

## Tests and gates

- `astro check` must be clean.
- `verify:golden` is the regression gate (strict at cutover).
- `verify:seo` requires every indexable page to carry canonical, hreflang,
  Open Graph, Twitter Card and JSON-LD metadata, with real image dimensions.
- `check-links --all` and `check-html` run against `astro/dist`.
- Playwright smoke covers pages, widgets, language switching and the apps.

## Deployment

`.github/workflows/deploy-pages.yml` is the production deploy.
The old `jekyll-gh-pages.yml` workflow was removed together with the Jekyll
tree; rollback is via git history.

## Migration note

The Jekyll tree was removed after parity was established. The migration
extractor and old parity scripts are archived under
`astro/scripts/legacy/` and require a pre-cleanup `_site` snapshot; do not wire
them into CI.
