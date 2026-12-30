#!/usr/bin/env node
/**
 * Live deployment gate. Run after a Pages deploy or on a schedule.
 *
 *   LIVE_BASE_URL=https://wombat-gov.dev npm run verify:live
 */
import process from 'node:process';

const BASE_URL = (process.env.LIVE_BASE_URL || 'https://wombat-gov.dev').replace(/\/+$/, '');
const WWW_URL = BASE_URL.replace('://', '://www.');
const failures = [];

function check(name, ok, detail = '') {
  if (!ok) failures.push(`${name}${detail ? `: ${detail}` : ''}`);
}

async function fetchText(path, attempts = 4) {
  const url = path.startsWith('http') ? path : BASE_URL + path;
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        redirect: 'follow',
        headers: { 'User-Agent': 'wombat-live-check/1.0' },
      });
      const text = await response.text();
      if (response.ok || attempt === attempts) return { response, text, url };
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
  }
  throw lastError ?? new Error(`fetch failed: ${url}`);
}

function headOf(html) {
  return (html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i) || [])[1] || '';
}

function canonicalOf(head) {
  return (head.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) || [])[1];
}

const pages = [
  '/',
  '/de/',
  '/cloud/aws/',
  '/pillars/security/',
  '/wombatpass/scorecard/',
];

for (const path of pages) {
  let page;
  try {
    page = await fetchText(path);
  } catch (error) {
    failures.push(`${path}: ${error.message}`);
    continue;
  }
  check(`${path} status`, page.response.status === 200, String(page.response.status));
  const head = headOf(page.text);
  check(`${path} canonical`, canonicalOf(head) === BASE_URL + path, canonicalOf(head));
  check(`${path} no www canonical`, !/https:\/\/www\.wombat-gov\.dev/i.test(head));
  check(`${path} og:image`, new RegExp(`content="${BASE_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/`).test(head));
  check(`${path} x-default`, /hreflang=["']x-default["']/i.test(head));
}

try {
  const docs = await fetchText('/docs/');
  check('/docs/ status', docs.response.status === 200, String(docs.response.status));
  if (BASE_URL === 'https://wombat-gov.dev') {
    const docsCanonical = canonicalOf(headOf(docs.text));
    check(
      '/docs/ canonical',
      Boolean(docsCanonical?.startsWith(`${BASE_URL}/docs/`)),
      docsCanonical
    );
    check('/docs/ no www', !/https:\/\/www\.wombat-gov\.dev/i.test(headOf(docs.text)));
  }
} catch (error) {
  failures.push(`/docs/: ${error.message}`);
}

try {
  const home = await fetchText('/');
  check('home language menu', (home.text.match(/data-lang-option=/g) || []).length === 8);
  check('home language alternates', /id="lang-alternates"/.test(home.text));
} catch (error) {
  failures.push(`home language menu: ${error.message}`);
}

try {
  const robots = await fetchText('/robots.txt');
  check(
    'robots sitemap',
    robots.text.includes(`Sitemap: ${BASE_URL}/sitemap.xml`),
    robots.text.trim()
  );
  check('robots no www', !robots.text.includes('www.wombat-gov.dev'));
} catch (error) {
  failures.push(`robots.txt: ${error.message}`);
}

try {
  const sitemap = await fetchText('/sitemap.xml');
  const locs = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  check('sitemap count', locs.length === 448, String(locs.length));
  check('sitemap apex only', locs.every((loc) => loc.startsWith(BASE_URL + '/')), `${locs.length} URLs`);
  check('sitemap no www', !sitemap.text.includes('www.wombat-gov.dev'));
} catch (error) {
  failures.push(`sitemap.xml: ${error.message}`);
}

try {
  const feed = await fetchText('/feed.xml');
  const entries = (feed.text.match(/<entry\b/g) || []).length;
  check('feed entries', entries === 10, String(entries));
  check('feed no www', !feed.text.includes('www.wombat-gov.dev'));
} catch (error) {
  failures.push(`feed.xml: ${error.message}`);
}

for (const path of ['/install.sh', '/install.ps1', '/.well-known/security.txt']) {
  try {
    const asset = await fetchText(path);
    check(`${path} status`, asset.response.status === 200, String(asset.response.status));
    if (path.endsWith('security.txt')) {
      check('security.txt apex', asset.text.includes(`Canonical: ${BASE_URL}/.well-known/security.txt`));
      check('security.txt no www', !asset.text.includes('www.wombat-gov.dev'));
    }
  } catch (error) {
    failures.push(`${path}: ${error.message}`);
  }
}

if (BASE_URL === 'https://wombat-gov.dev') {
  try {
    const www = await fetch(WWW_URL, { redirect: 'manual' });
    const location = www.headers.get('location') || '';
    check(
      'www redirects to apex',
      [301, 302, 307, 308].includes(www.status) && location.startsWith(BASE_URL),
      `${www.status} ${location}`
    );
  } catch (error) {
    failures.push(`www redirect: ${error.message}`);
  }
}

console.log(`Live checks against ${BASE_URL}: ${failures.length} problem(s)`);
for (const failure of failures) console.log('  ✗ ' + failure);
process.exitCode = failures.length ? 1 : 0;
