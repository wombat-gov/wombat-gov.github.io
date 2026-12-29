#!/usr/bin/env node
/**
 * Phase 0: snapshot the final Jekyll build into a committed golden baseline.
 *
 *   bundle exec jekyll build          # at the repository root
 *   node astro/scripts/snapshot-jekyll.mjs
 *
 * Outputs (astro/tests/golden/):
 *   urls.json          every HTML URL + route kind
 *   sitemap-urls.json  the URLs from _site/sitemap.xml
 *   redirects.json     source -> redirect target
 *   feed.json          feed entries (url, title, updated, id)
 *   pages.json         per-URL title, description, <main> text and body links
 *
 * Do not re-run this after a partial migration; it is the frozen reference for
 * "no regressions" until Jekyll is deleted.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const SITE = path.join(ROOT, '_site');
const OUT = path.resolve(__dirname, '../tests/golden');
const SITE_URL = 'https://www.wombat-gov.dev';

const SKIP_DIRS = new Set([
  'docs', 'assets', 'images', 'css', 'js', 'badges', 'downloads',
  'node_modules', 'test-results', 'tmp', 'build',
]);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function toUrl(file) {
  const relative = path.relative(SITE, file).split(path.sep).join('/');
  if (relative === 'index.html') return '/';
  if (relative.endsWith('/index.html')) return '/' + relative.slice(0, -'index.html'.length);
  return '/' + relative;
}

const ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#39': "'",
  '#x27': "'",
  nbsp: ' ',
};

/** Single-pass decode: output is never re-scanned for another entity. */
function decode(value) {
  return String(value).replace(/&(amp|lt|gt|quot|#0*39|#x27|nbsp);/gi, (entity, name) => {
    const key = name.toLowerCase().replace(/^#0+/, '#');
    return ENTITIES[key] ?? entity;
  });
}

function bodyOf(html) {
  const match = html.match(/<main\b[^>]*\bid=["']main["'][^>]*>([\s\S]*?)<\/main>/i);
  return (match ? match[1] : '')
    .replace(/<template[\s\S]*?<\/template>/gi, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script(?:\s[^>]*)?>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style(?:\s[^>]*)?>/gi, ' ');
}

function textOf(html) {
  return decode(
    bodyOf(html)
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function hrefsOf(html) {
  return [...bodyOf(html).matchAll(/\shref=["']([^"']+)["']/gi)].map((m) => m[1]);
}

function titleOf(html) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? decode(match[1].replace(/\s+/g, ' ').trim()) : '';
}

function descriptionOf(html) {
  const match = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i);
  return match ? decode(match[1]) : '';
}

function redirectTarget(html) {
  const refresh = html.match(
    /<meta[^>]+http-equiv=["']refresh["'][^>]*content=["'][^"']*url=([^"']+)["']/i
  );
  if (refresh) return refresh[1];
  const replace = html.match(/location\.replace\(["']([^"']+)["']/);
  return replace ? replace[1] : null;
}

function routeKind(url, html) {
  if (redirectTarget(html)) return 'redirect';
  if (/^\/(de\/)?blog\/$/.test(url)) return 'blog-index';
  if (/^\/(de\/)?blog\/category\//.test(url)) return 'blog-category';
  if (/^\/category\//.test(url)) return 'archive';
  if (/^\/(de\/)?staff_members\//.test(url)) return 'staff';
  if (/\/\d{4}\/\d{2}\/\d{2}\//.test(url)) return 'post';
  if (/^\/(de\/)?wombat\/$/.test(url) || /^\/(de\/)?wombatpass\/scorecard\/$/.test(url)) return 'app';
  return 'page';
}

function sitemapUrls() {
  const file = path.join(SITE, 'sitemap.xml');
  if (!fs.existsSync(file)) return [];
  const xml = fs.readFileSync(file, 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) =>
    decode(match[1]).replace(SITE_URL, '')
  );
}

function feedEntries() {
  const file = path.join(SITE, 'feed.xml');
  if (!fs.existsSync(file)) return [];
  const xml = fs.readFileSync(file, 'utf8');
  return [...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/g)].map((match) => {
    const entry = match[1];
    const title = entry.match(/<title[^>]*>([\s\S]*?)<\/title>/);
    const link = entry.match(/<link[^>]*href=["']([^"']+)["']/);
    const updated = entry.match(/<updated>([^<]+)<\/updated>/);
    const id = entry.match(/<id>([^<]+)<\/id>/);
    return {
      title: title ? decode(title[1].trim()) : '',
      url: link ? decode(link[1]).replace(SITE_URL, '') : '',
      updated: updated ? updated[1] : '',
      id: id ? id[1] : '',
    };
  });
}

fs.mkdirSync(OUT, { recursive: true });
if (!fs.existsSync(SITE)) {
  console.error('Missing _site. Run "bundle exec jekyll build" first.');
  process.exit(1);
}

const urls = [];
const pages = {};
const redirects = {};

for (const file of walk(SITE)) {
  const url = toUrl(file);
  const html = fs.readFileSync(file, 'utf8');
  const kind = routeKind(url, html);
  const target = redirectTarget(html);
  urls.push({ url, kind, ...(target ? { redirectTo: target } : {}) });
  if (target) {
    redirects[url] = target;
    pages[url] = { kind, title: titleOf(html), redirectTo: target };
    continue;
  }
  pages[url] = {
    kind,
    title: titleOf(html),
    description: descriptionOf(html),
    text: textOf(html),
    links: hrefsOf(html),
  };
}

urls.sort((a, b) => a.url.localeCompare(b.url));
const sitemap = sitemapUrls();
const feed = feedEntries();

fs.writeFileSync(path.join(OUT, 'urls.json'), JSON.stringify(urls, null, 2));
fs.writeFileSync(path.join(OUT, 'sitemap-urls.json'), JSON.stringify(sitemap, null, 2));
fs.writeFileSync(path.join(OUT, 'redirects.json'), JSON.stringify(redirects, null, 2));
fs.writeFileSync(path.join(OUT, 'feed.json'), JSON.stringify(feed, null, 2));
fs.writeFileSync(path.join(OUT, 'pages.json'), JSON.stringify(pages, null, 2));

const counts = urls.reduce((acc, item) => {
  acc[item.kind] = (acc[item.kind] ?? 0) + 1;
  return acc;
}, {});

console.log(`Golden snapshot written to ${path.relative(ROOT, OUT)}`);
console.log(`  HTML URLs:      ${urls.length}`);
console.log(`  sitemap URLs:   ${sitemap.length}`);
console.log(`  feed entries:   ${feed.length}`);
console.log(`  redirects:      ${Object.keys(redirects).length}`);
console.log('  route kinds:', counts);
