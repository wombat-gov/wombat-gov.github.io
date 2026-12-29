#!/usr/bin/env node
/**
 * Compares every Astro-built page with the Jekyll render it was extracted from.
 * Checks body text, body links, title and meta description.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOCALES, routes, routeMeta } from '../src/i18n/routes.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const SITE = path.join(ROOT, '_site');
const DIST = path.resolve(__dirname, '../dist');

function sourceFile(url) {
  if (url === '/') return path.join(SITE, 'index.html');
  if (url.endsWith('/')) return path.join(SITE, url.slice(1), 'index.html');
  return path.join(SITE, url.slice(1));
}
function distFile(url) {
  if (url === '/') return path.join(DIST, 'index.html');
  if (url.endsWith('/')) return path.join(DIST, url.slice(1), 'index.html');
  if (url.endsWith('.html')) return path.join(DIST, url.slice(1));
  return path.join(DIST, url.slice(1), 'index.html');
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

let checked = 0;
const issues = [];
for (const ref of Object.keys(routes)) {
  for (const lang of LOCALES) {
    const url = routes[ref]?.[lang];
    if (!url) continue;
    const meta = routeMeta[ref]?.[lang];
    // Redirect stubs are compared by target only.
    const src = sourceFile(url);
    const dst = distFile(url);
    if (!fs.existsSync(src) || !fs.existsSync(dst)) {
      issues.push(`${ref}/${lang}: file missing (${fs.existsSync(src) ? '' : 'source '}${fs.existsSync(dst) ? '' : 'dist'})`);
      continue;
    }
    const srcHtml = fs.readFileSync(src, 'utf8');
    const dstHtml = fs.readFileSync(dst, 'utf8');
    checked += 1;
    if (meta?.layout === 'redirect') {
      if (!/http-equiv=["']refresh["']/i.test(dstHtml)) issues.push(`${ref}/${lang}: redirect page lacks meta refresh`);
      continue;
    }
    if (textOf(srcHtml) !== textOf(dstHtml)) {
      const a = textOf(srcHtml);
      const b = textOf(dstHtml);
      let i = 0;
      while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
      issues.push(`${ref}/${lang}: text differs at ${i}: "${a.slice(i, i + 50)}" vs "${b.slice(i, i + 50)}"`);
    }
    if (hrefsOf(srcHtml).join('|') !== hrefsOf(dstHtml).join('|')) {
      const a = hrefsOf(srcHtml);
      const b = hrefsOf(dstHtml);
      issues.push(`${ref}/${lang}: body links differ (${a.length} vs ${b.length})`);
    }
    if (titleOf(srcHtml) !== titleOf(dstHtml)) {
      issues.push(`${ref}/${lang}: title "${titleOf(srcHtml)}" vs "${titleOf(dstHtml)}"`);
    }
    if (descriptionOf(srcHtml) !== descriptionOf(dstHtml)) {
      issues.push(`${ref}/${lang}: description differs`);
    }
  }
}

console.log(`Checked ${checked} pages; ${issues.length} issue(s).`);
for (const issue of issues.slice(0, 40)) console.log(' -', issue);
if (issues.length > 40) console.log(` ... ${issues.length - 40} more`);
process.exitCode = issues.length ? 1 : 0;
