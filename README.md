# Wombat Website

Offizielle Website für das **Wombat**-Projekt — ein community-geführtes,
cloud-agnostisches Framework für sichere und nachhaltige Cloud-Architekturen.

**Live-Site**: https://www.wombat-gov.dev/

## Architektur

Die Site besteht aus zwei Teilen:

- **Astro** (`astro/`) — Marketing, Blog, Produktseiten, Control Room und
  Scorecard. Baut nach `astro/dist/`.
- **Antora** — technische Dokumentation aus dem `framework`-Repository. Baut
  nach `_site/docs/` und wird in `astro/dist/docs/` gemerged.

Details zu Komponenten, i18n, Content und Deployment stehen in
[`astro/README.md`](astro/README.md).

## Schnellstart

```bash
npm ci
npm --prefix astro ci
npm --prefix astro run dev          # http://localhost:4321

npm --prefix astro run build        # -> astro/dist
npm --prefix astro run check        # TypeScript/Astro
npm --prefix astro run verify:golden
npm --prefix astro run smoke        # Playwright (Server nötig)
```

Komplette Site inklusive Docs:

```bash
task site:build     # Astro + Antora + Merge nach astro/dist/docs
task site:serve     # http://localhost:8000/
```

Ohne `task`:

```bash
npm run astro:build
npm run docs:build:local
mkdir -p astro/dist/docs && cp -R _site/docs/. astro/dist/docs/
python3 -m http.server 8000 -d astro/dist
```

## Inhalte bearbeiten

- **Marketing-Seiten:** `astro/src/content/routes/` (ein Template pro Route,
  lokalisierte Strings in `<lang>.json`) oder die Komponenten unter
  `astro/src/components/`.
- **Blog:** `astro/src/data/posts.json` (Metadaten + gerenderte Artikel).
  Neue Posts werden direkt in `posts.json` gepflegt; der Migrations-Extraktor
  unter `astro/scripts/legacy/` ist archiviert und nicht Teil des Builds.
- **Daten:** `astro/content-source/data/` (YAML-Quellen), `astro/src/data/`
  (JSON-Module) und `astro/src/i18n/` (typisierte UI-Texte).
- **Assets:** `astro/public/` (`images`, `assets`, `downloads`, `badges`).
- **Dokumentation:** `docs/` (Submodule) und die Antora-Playbooks.

## Deployment

`.github/workflows/deploy-pages.yml` baut Astro, prüft die Golden-Parität,
baut Antora, merged `_site/docs` nach `astro/dist/docs` und deployt
`astro/dist` auf GitHub Pages.

Der alte Jekyll-Workflow wurde zusammen mit dem Jekyll-Baum entfernt; Rollback
erfolgt über die Git-Historie.

## Checks

```bash
npm run astro:check
npm run verify:golden
SITE_DIR=astro/dist node scripts/check-links.mjs --all
SITE_DIR=astro/dist node scripts/check-html.mjs
npm run astro:smoke
```

Die Golden-Baseline liegt unter `astro/tests/golden/` und friert die letzte
Jekyll-Ausgabe ein (514 URLs, 454 Sitemap-URLs, 10 Feed-Einträge, 50
Redirects). Sie bleibt der Regressionsschutz, auch nachdem Jekyll entfernt
wurde.
