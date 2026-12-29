#!/usr/bin/env node
/**
 * Refreshes title and description in the golden baseline after a deliberate
 * SEO change, but only for pages whose <main> text and body links still match.
 *
 *   npm run build
 *   npm run golden:sync-meta
 *   npm run verify:golden
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GOLDEN = path.resolve(__dirname, '../tests/golden/pages.json');
const DIST = path.resolve(__dirname, '../dist');
const SKIP_DIRS = new Set([
  'docs', 'assets', 'images', 'css', 'js', 'badges', 'downloads', 'node_modules', '_astro',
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
  const relative = path.relative(DIST, file).split(path.sep).join('/');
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
  return [...bodyOf(html).matchAll(/\shref=["']([^"']+)["']/gi)].map((m) =>
    m[1].replace(/&amp;/g, '&')
  );
}

function titleOf(html) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? decode(match[1].replace(/\s+/g, ' ').trim()) : '';
}

function descriptionOf(html) {
  const match = html.match(/<meta\s+name=["']description["']\s+content=(["'])([\s\S]*?)\1/i);
  return match ? decode(match[2]) : '';
}

const pages = JSON.parse(fs.readFileSync(GOLDEN, 'utf8'));
const byUrl = new Map(walk(DIST).map((file) => [toUrl(file), file]));
const changed = [];
const blocked = [];

for (const [url, golden] of Object.entries(pages)) {
  if (golden.kind === 'redirect') continue;
  const file = byUrl.get(url);
  if (!file) {
    blocked.push(`${url}: missing from dist`);
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');
  if (textOf(html) !== golden.text || hrefsOf(html).join('|') !== golden.links.join('|')) {
    blocked.push(`${url}: body text or links changed; refusing to update metadata`);
    continue;
  }
  const title = titleOf(html);
  const description = descriptionOf(html);
  if (title !== golden.title || description !== golden.description) {
    changed.push(url);
    golden.title = title;
    golden.description = description;
  }
}

if (blocked.length) {
  console.error(`Refusing to update ${blocked.length} page(s):`);
  for (const line of blocked.slice(0, 40)) console.error('  ' + line);
  if (blocked.length > 40) console.error(`  ... ${blocked.length - 40} more`);
  process.exit(1);
}

fs.writeFileSync(GOLDEN, JSON.stringify(pages, null, 2) + '\n');
console.log(`Synced title/description for ${changed.length} page(s).`);
for (const url of changed.slice(0, 30)) console.log('  ' + url);
if (changed.length > 30) console.log(`  ... ${changed.length - 30} more`);
