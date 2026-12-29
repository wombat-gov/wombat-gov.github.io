# Wombat Website — Quick Start

## Prerequisites

- **Node.js 20+** (Node 24 recommended)
- **Task** (optional, for `task` commands)
- **Git**

Ruby/Jekyll is no longer required. Documentation builds use Antora via Node.

## Install

```bash
git clone https://github.com/WAF2p/waf2p.github.io.git
cd waf2p.github.io
npm ci
npm --prefix astro ci
```

## Develop

```bash
npm --prefix astro run dev      # http://localhost:4321
```

## Build

```bash
npm --prefix astro run build    # -> astro/dist
```

Complete site with docs:

```bash
task site:build
task site:serve                 # http://localhost:8000/
```

Or manually:

```bash
npm run astro:build
npm run docs:build:local        # reads ../framework and ../framework-en
mkdir -p astro/dist/docs && cp -R _site/docs/. astro/dist/docs/
python3 -m http.server 8000 -d astro/dist
```

For the production docs build (remote framework branches):

```bash
npm run docs:build
```

## Verify

```bash
npm run astro:check
npm run verify:golden
SITE_DIR=astro/dist npm run check:links
SITE_DIR=astro/dist npm run check:html
npm run astro:smoke             # needs a server on BASE_URL
```

## Where things live

- `astro/src/` — Astro pages, components, i18n, data
- `astro/public/` — images, assets, downloads, badges, CNAME, robots
- `astro/tests/golden/` — frozen Jekyll parity baseline
- `astro/content-source/data/` — original YAML data sources
- `docs/` — Antora docs submodule
- `_site/docs/` — generated Antora output (not committed)
