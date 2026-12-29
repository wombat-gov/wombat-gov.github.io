#!/usr/bin/env node
/**
 * Compares the Astro build against the frozen Jekyll golden baseline.
 *
 *   npm run build
 *   npm run verify:golden              # strict
 *   npm run verify:golden -- --allow-missing   # Phase 0..5 progress report
 *
 * Checks: every baseline URL exists, redirect targets match, and <main> text,
 * body links, title and description match. The 8 new German pages and any
 * documented intentional differences are listed in tests/golden/allowlist.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GOLDEN = path.resolve(__dirname, '../tests/golden');
const DIST = path.resolve(__dirname, '../dist');
const ALLOW_MISSING = process.argv.includes('--allow-missing');
const MAX_REPORT = 40;

const SKIP_DIRS = new Set([
  'docs', 'assets', 'images', 'css', 'js', 'badges', 'downloads',
  'node_modules', '_astro',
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

function distFile(url) {
  if (url === '/') return path.join(DIST, 'index.html');
  if (url.endsWith('/')) return path.join(DIST, url.slice(1), 'index.html');
  return path.join(DIST, url.slice(1));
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
  return [...bodyOf(html).matchAll(/\shref=["']([^"']+)["']/gi)].map((m) => m[1].replace(/&amp;/g, '&'));
}

function titleOf(html) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? decode(match[1].replace(/\s+/g, ' ').trim()) : '';
}

function descriptionOf(html) {
  const match = html.match(/<meta\s+name=["']description["']\s+content=(["'])([\s\S]*?)\1/i);
  return match ? decode(match[2]) : '';
}

function redirectTarget(html) {
  const refresh = html.match(
    /<meta[^>]+http-equiv=["']refresh["'][^>]*content=["'][^"']*url=([^"']+)["']/i
  );
  if (refresh) return refresh[1];
  const replace = html.match(/location\.replace\(["']([^"']+)["']/);
  return replace ? replace[1] : null;
}

const pages = JSON.parse(fs.readFileSync(path.join(GOLDEN, 'pages.json'), 'utf8'));
const allowlist = JSON.parse(fs.readFileSync(path.join(GOLDEN, 'allowlist.json'), 'utf8'));
const allowedExtras = new Set(allowlist.expectedExtraUrls ?? []);
const differences = allowlist.expectedDifferences ?? {};

const distUrls = new Set(walk(DIST).map(toUrl));
const goldenUrls = Object.keys(pages);
const missing = [];
const issues = [];

for (const url of goldenUrls) {
  const file = distFile(url);
  const golden = pages[url];
  if (!fs.existsSync(file)) {
    missing.push(url);
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');
  if (golden.kind === 'redirect') {
    const target = redirectTarget(html);
    if (target !== golden.redirectTo) {
      issues.push(`${url}: redirect target "${golden.redirectTo}" vs "${target}"`);
    }
    continue;
  }
  const ignored = new Set(differences[url] ?? []);

  if (!ignored.has('title') && titleOf(html) !== golden.title) {
    issues.push(`${url}: title "${golden.title}" vs "${titleOf(html)}"`);
  }
  if (!ignored.has('description') && descriptionOf(html) !== golden.description) {
    issues.push(`${url}: description differs`);
  }
  if (!ignored.has('text') && textOf(html) !== golden.text) {
    const a = golden.text;
    const b = textOf(html);
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
    issues.push(`${url}: text differs at ${i}: "${a.slice(i, i + 40)}" vs "${b.slice(i, i + 40)}"`);
  }
  if (!ignored.has('links') && hrefsOf(html).join('|') !== golden.links.join('|')) {
    issues.push(`${url}: body links differ (${golden.links.length} vs ${hrefsOf(html).length})`);
  }
}

const extras = [...distUrls].filter((url) => !(url in pages)).sort();
const unexpectedExtras = extras.filter((url) => !allowedExtras.has(url));

console.log(`Golden URLs: ${goldenUrls.length}; Astro URLs: ${distUrls.size}`);
console.log(`Missing: ${missing.length}; differences: ${issues.length}; extras: ${extras.length} (${unexpectedExtras.length} unexpected)`);

for (const url of missing.slice(0, MAX_REPORT)) console.log('  missing', url);
if (missing.length > MAX_REPORT) console.log(`  ... ${missing.length - MAX_REPORT} more missing`);
for (const issue of issues.slice(0, MAX_REPORT)) console.log('  diff   ', issue);
if (issues.length > MAX_REPORT) console.log(`  ... ${issues.length - MAX_REPORT} more differences`);
for (const url of unexpectedExtras.slice(0, MAX_REPORT)) console.log('  extra  ', url);

const failed = issues.length > 0 || unexpectedExtras.length > 0 || (missing.length > 0 && !ALLOW_MISSING);
if (missing.length && ALLOW_MISSING) {
  console.log('(missing URLs allowed in this run; remove --allow-missing for the cutover gate)');
}
process.exitCode = failed ? 1 : 0;
