#!/usr/bin/env node
/**
 * Builds a migration checklist from the frozen golden baseline and the current
 * Astro build. This is planning metadata only; it does not generate routes.
 *
 *   node astro/scripts/build-route-manifest.mjs
 *
 * Output: astro/src/data/migration-manifest.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASTRO = path.resolve(__dirname, '..');
const GOLDEN = path.join(ASTRO, 'tests/golden');
const DIST = path.join(ASTRO, 'dist');
const OUT = path.join(ASTRO, 'src/data/migration-manifest.json');

const SKIP_DIRS = new Set([
  'docs', 'assets', 'images', 'css', 'js', 'badges', 'downloads',
  'node_modules', '_astro',
]);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function distUrl(file) {
  const relative = path.relative(DIST, file).split(path.sep).join('/');
  if (relative === 'index.html') return '/';
  if (relative.endsWith('/index.html')) return '/' + relative.slice(0, -'index.html'.length);
  return '/' + relative;
}

function localeOf(url) {
  const first = url.split('/')[1];
  return ['de', 'fr', 'nl', 'es', 'it', 'pl', 'pt'].includes(first) ? first : 'en';
}

function groupOf(url, kind) {
  if (kind === 'post') return 'posts';
  if (kind === 'staff') return 'staff';
  if (kind === 'blog-index' || kind === 'blog-category' || kind === 'archive') return 'blog';
  if (/^\/(de\/)?cloud\//.test(url)) return 'cloud';
  if (/^\/(de\/)?compliance\//.test(url)) return 'compliance';
  if (/^\/(de\/)?for\//.test(url)) return 'personas';
  if (/^\/(de\/)?contributors\//.test(url)) return 'contributors';
  if (kind === 'app') return 'apps';
  return 'bespoke';
}

function componentId(url) {
  return url
    .replace(/^\/(de|fr|nl|es|it|pl|pt)\//, '/')
    .replace(/^\/|\/$/g, '')
    .replace(/\//g, '_') || 'home';
}

const urls = JSON.parse(fs.readFileSync(path.join(GOLDEN, 'urls.json'), 'utf8'));
const pages = JSON.parse(fs.readFileSync(path.join(GOLDEN, 'pages.json'), 'utf8'));
const built = new Set(walk(DIST).map(distUrl));

const missing = urls
  .filter((entry) => !built.has(entry.url))
  .map((entry) => {
    const page = pages[entry.url] ?? {};
    return {
      url: entry.url,
      kind: entry.kind,
      group: groupOf(entry.url, entry.kind),
      locale: localeOf(entry.url),
      id: componentId(entry.url),
      title: page.title ?? '',
      description: page.description ?? '',
    };
  });

const groups = missing.reduce((acc, entry) => {
  acc[entry.group] = (acc[entry.group] ?? 0) + 1;
  return acc;
}, {});

const manifest = {
  generatedFrom: {
    goldenUrls: urls.length,
    astroUrls: built.size,
  },
  missing: missing.length,
  groups,
  entries: missing,
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(manifest, null, 2));

console.log(`Migration manifest: ${missing.length} missing URLs`);
for (const [group, count] of Object.entries(groups).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${String(count).padStart(3)}  ${group}`);
}
console.log(`Written to ${path.relative(ASTRO, OUT)}`);
