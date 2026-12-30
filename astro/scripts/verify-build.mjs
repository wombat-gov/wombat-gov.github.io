#!/usr/bin/env node
/**
 * Delivery contracts for the built artifact: Atom feed and redirects.
 *
 *   npm run build
 *   npm run verify:build
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { XMLParser } from 'fast-xml-parser';
import { SyntaxValidator } from 'fast-xml-validator';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '../dist');
const SITE_URL = 'https://wombat-gov.dev';
const SKIP_DIRS = new Set([
  'docs', 'assets', 'images', 'css', 'js', 'badges', 'downloads', '_astro',
]);
const EXPECTED_FEED_ENTRIES = 10;

const problems = [];
const warnings = [];

function fail(message) {
  problems.push(message);
}

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

function urlOf(file) {
  const relative = path.relative(DIST, file).split(path.sep).join('/');
  if (relative === 'index.html') return '/';
  if (relative.endsWith('/index.html')) return '/' + relative.slice(0, -'index.html'.length);
  return '/' + relative;
}

function fileFor(url) {
  const clean = url.split('#')[0].split('?')[0];
  if (clean === '/') return path.join(DIST, 'index.html');
  if (clean.endsWith('/')) return path.join(DIST, clean.slice(1), 'index.html');
  return path.join(DIST, clean.slice(1));
}

function exists(url) {
  const clean = url.split('#')[0].split('?')[0];
  const target = fileFor(clean);
  if (fs.existsSync(target)) return true;
  if (!clean.endsWith('/')) {
    return (
      fs.existsSync(target + '.html') ||
      fs.existsSync(path.join(target, 'index.html'))
    );
  }
  return false;
}

function textOf(value) {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return textOf(value[0]);
  return String(value['#text'] ?? '');
}

function verifyFeed() {
  const file = path.join(DIST, 'feed.xml');
  if (!fs.existsSync(file)) {
    fail('feed.xml missing');
    return;
  }
  const xml = fs.readFileSync(file, 'utf8');
  try {
    SyntaxValidator.validate(xml);
  } catch (error) {
    fail(`feed.xml is not well-formed XML: ${error.message}`);
    return;
  }

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    removeNSPrefix: true,
    isArray: (name) => name === 'entry' || name === 'link' || name === 'category',
  });
  let feed;
  try {
    feed = parser.parse(xml).feed;
  } catch (error) {
    fail(`feed.xml parse failed: ${error.message}`);
    return;
  }
  if (!feed) {
    fail('feed.xml has no <feed> root');
    return;
  }

  const entries = feed.entry ?? [];
  if (entries.length !== EXPECTED_FEED_ENTRIES) {
    fail(`feed has ${entries.length} entries, expected ${EXPECTED_FEED_ENTRIES}`);
  }

  const self = (feed.link ?? []).find((link) => link['@_rel'] === 'self');
  if (self?.['@_href'] !== `${SITE_URL}/feed.xml`) {
    fail('feed self link is missing or not canonical');
  }
  if (!textOf(feed.title)) fail('feed title is empty');
  if (!feed.updated || Number.isNaN(Date.parse(feed.updated))) {
    fail('feed updated timestamp is missing or invalid');
  }

  const ids = new Set();
  const urls = new Set();
  const languages = new Map();
  for (const [index, entry] of entries.entries()) {
    const label = `feed entry ${index + 1}`;
    const id = textOf(entry.id);
    const title = textOf(entry.title);
    const published = entry.published ?? entry.updated;
    const links = entry.link ?? [];
    const alternate = links.find((link) => link['@_rel'] === 'alternate') ?? links[0];
    const href = alternate?.['@_href'];
    const content = textOf(entry.content ?? entry.summary);

    if (!id) fail(`${label}: missing id`);
    if (!title) fail(`${label}: missing title`);
    if (!href) fail(`${label}: missing alternate link`);
    if (!content) fail(`${label}: missing content`);
    if (!published || Number.isNaN(Date.parse(published))) {
      fail(`${label}: invalid published/updated timestamp`);
    }
    if (id) {
      if (ids.has(id)) fail(`${label}: duplicate id ${id}`);
      ids.add(id);
    }
    if (href) {
      if (!href.startsWith(SITE_URL + '/')) {
        fail(`${label}: link is not absolute (${href})`);
      } else {
        const url = href.slice(SITE_URL.length);
        if (urls.has(url)) fail(`${label}: duplicate link ${url}`);
        urls.add(url);
        if (!exists(url)) fail(`${label}: link target missing from dist (${url})`);
      }
    }
    const lang = entry['@_lang'] ?? 'unknown';
    languages.set(lang, (languages.get(lang) ?? 0) + 1);
  }

  if (entries.length && !languages.has('en')) fail('feed has no English entries');
  if (entries.length && !languages.has('de')) fail('feed has no German entries');
  for (const [lang, count] of languages) {
    if (count !== 5) warnings.push(`feed has ${count} ${lang} entries (expected 5)`);
  }
}

function redirectTarget(html) {
  const refresh = html.match(
    /<meta[^>]+http-equiv=["']refresh["'][^>]*content=["'][^"']*url=([^"'\s]+)["']/i
  );
  if (refresh) return refresh[1];
  // Normal pages also contain a host-canonicalisation location.replace for
  // waf2p.dev. Redirect documents are the ones without <main> that are noindex.
  if (/<main\b/i.test(html)) return null;
  if (!/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html)) return null;
  const replace = html.match(/location\.replace\(["']([^"']+)["']/);
  return replace ? replace[1] : null;
}

function canonicalOf(html) {
  const match = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
  return match ? match[1] : null;
}

function verifyRedirects() {
  const redirects = new Map();
  for (const file of walk(DIST)) {
    const html = fs.readFileSync(file, 'utf8');
    const target = redirectTarget(html);
    if (!target) continue;

    const url = urlOf(file);
    redirects.set(url, target);

    if (!target.startsWith('/')) {
      fail(`${url}: redirect target is not root-relative (${target})`);
    }
    if (target === url) fail(`${url}: redirects to itself`);
    if (!exists(target)) fail(`${url}: redirect target missing (${target})`);

    const canonical = canonicalOf(html);
    if (canonical !== SITE_URL + target) {
      fail(`${url}: canonical ${canonical ?? '(missing)'} != ${SITE_URL + target}`);
    }
    if (!/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html)) {
      fail(`${url}: redirect page is not noindex`);
    }
  }

  if (redirects.size === 0) fail('no redirect pages found');

  // Detect chains and cycles.
  for (const start of redirects.keys()) {
    const seen = new Set();
    let current = start;
    while (redirects.has(current)) {
      if (seen.has(current)) {
        fail(`redirect cycle starting at ${start}`);
        break;
      }
      seen.add(current);
      current = redirects.get(current);
    }
  }

  return redirects.size;
}

verifyFeed();
const redirectCount = verifyRedirects();

const unique = [...new Set(problems)];
console.log(`Feed entries: ${EXPECTED_FEED_ENTRIES}; redirects: ${redirectCount}`);
console.log(`Problems: ${unique.length}; warnings: ${warnings.length}`);
for (const problem of unique.slice(0, 60)) console.log('  ✗ ' + problem);
if (unique.length > 60) console.log(`  ... ${unique.length - 60} more`);
for (const warning of warnings.slice(0, 20)) console.log('  ! ' + warning);
process.exitCode = unique.length ? 1 : 0;
