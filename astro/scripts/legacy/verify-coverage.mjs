#!/usr/bin/env node
/**
 * Cutover gate: lists every Jekyll marketing URL that Astro does not yet emit.
 * Exits non-zero while any page is still Jekyll-only, so a full replacement
 * cannot silently drop routes. Docs are excluded.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const SITE = path.join(ROOT, '_site');
const DIST = path.resolve(__dirname, '../dist');

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    if (['docs', 'assets', 'images', 'css', 'js', 'badges', 'downloads', 'node_modules'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function toUrl(file, base) {
  const relative = path.relative(base, file).split(path.sep).join('/');
  if (relative === 'index.html') return '/';
  if (relative.endsWith('/index.html')) return '/' + relative.slice(0, -'index.html'.length);
  return '/' + relative;
}

const source = new Set(walk(SITE).map((file) => toUrl(file, SITE)));
const built = new Set(walk(DIST).map((file) => toUrl(file, DIST)));

const missing = [...source].filter((url) => !built.has(url)).sort();
const extra = [...built].filter((url) => !source.has(url)).sort();

const groups = new Map();
for (const url of missing) {
  const segment = url.split('/')[1] || '(root)';
  groups.set(segment, (groups.get(segment) ?? 0) + 1);
}

console.log(`Jekyll URLs: ${source.size}`);
console.log(`Astro URLs:  ${built.size}`);
console.log(`Missing:     ${missing.length}`);
console.log(`Extra:       ${extra.length}`);
if (groups.size) {
  console.log('\nMissing by top-level path:');
  for (const [name, count] of [...groups.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${String(count).padStart(3)}  /${name}/`);
  }
}
if (missing.length) {
  console.log('\nFirst 25 missing URLs:');
  for (const url of missing.slice(0, 25)) console.log('  -', url);
  console.log('\nCutover blocked: migrate the routes above before switching deployment.');
}
if (extra.length) {
  console.log('\nAstro-only URLs (expected for generated 404s/redirect stubs):');
  for (const url of extra.slice(0, 25)) console.log('  +', url);
}
process.exitCode = missing.length ? 1 : 0;
