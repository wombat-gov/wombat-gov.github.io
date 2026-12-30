#!/usr/bin/env node
/**
 * Stable route contract, independent of the migration text snapshot.
 *
 *   npm run build
 *   npm run verify:routes
 *
 * Every frozen Jekyll URL must exist. Redirects must point at their recorded
 * target. Real pages must keep a title, canonical link and <main> element.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '../dist');
const URLS = path.resolve(__dirname, '../tests/golden/urls.json');

const urls = JSON.parse(fs.readFileSync(URLS, 'utf8'));
const problems = [];

function fileFor(url) {
  if (url === '/') return path.join(DIST, 'index.html');
  if (url.endsWith('/')) return path.join(DIST, url.slice(1), 'index.html');
  return path.join(DIST, url.slice(1));
}

function redirectTarget(html) {
  const refresh = html.match(
    /<meta[^>]+http-equiv=["']refresh["'][^>]*content=["'][^"']*url=([^"'\s]+)["']/i
  );
  if (refresh) return refresh[1];
  const replace = html.match(/location\.replace\(["']([^"']+)["']/);
  return replace ? replace[1] : null;
}

for (const entry of urls) {
  const file = fileFor(entry.url);
  if (!fs.existsSync(file)) {
    problems.push(`${entry.url}: missing from dist`);
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');

  if (entry.kind === 'redirect') {
    const target = redirectTarget(html);
    if (target !== entry.redirectTo) {
      problems.push(
        `${entry.url}: redirect ${target ?? '(missing)'} != ${entry.redirectTo}`
      );
    } else if (!fs.existsSync(fileFor(entry.redirectTo))) {
      problems.push(`${entry.url}: redirect target missing (${entry.redirectTo})`);
    }
    continue;
  }

  if (!/<title[^>]*>\s*\S[\s\S]*?<\/title>/i.test(html)) {
    problems.push(`${entry.url}: missing title`);
  }
  if (!/<link[^>]+rel=["']canonical["'][^>]+href=["'][^"']+["']/i.test(html)) {
    problems.push(`${entry.url}: missing canonical`);
  }
  if (!/<main\b[^>]*\bid=["']main["']/i.test(html)) {
    problems.push(`${entry.url}: missing main#main`);
  }
}

console.log(`Route contract: ${urls.length} URLs; problems: ${problems.length}`);
for (const problem of problems.slice(0, 60)) console.log('  ✗ ' + problem);
if (problems.length > 60) console.log(`  ... ${problems.length - 60} more`);
process.exitCode = problems.length ? 1 : 0;
