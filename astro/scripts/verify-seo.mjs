#!/usr/bin/env node
/**
 * Verifies that every indexable marketing page carries a complete, consistent
 * set of SEO and social-sharing tags.
 *
 *   npm run build
 *   npm run verify:seo
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '../dist');
const PUBLIC = path.resolve(__dirname, '../public');
const SITE = 'https://www.wombat-gov.dev';
const SKIP_DIRS = new Set([
  'docs', 'assets', 'images', 'css', 'js', 'badges', 'downloads', 'node_modules', '_astro',
]);
const REQUIRED = [
  'og:type', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt',
  'og:site_name', 'og:locale', 'twitter:card', 'twitter:title', 'twitter:description',
  'twitter:image',
];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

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

function headOf(html) {
  return (html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i) || [])[1] || '';
}

function metaContent(head, property) {
  const pattern = new RegExp(
    `<meta\\s+(?:property|name)=["']${property.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']\\s+content=(["'])([\\s\\S]*?)\\1`,
    'gi'
  );
  return [...head.matchAll(pattern)].map((m) => decode(m[2]));
}

function imageDimensions(file) {
  try {
    const buf = fs.readFileSync(file);
    if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    if (buf.length > 10 && buf.toString('ascii', 0, 3) === 'GIF') {
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }
    if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < buf.length) {
        if (buf[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        const marker = buf[offset + 1];
        if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
          offset += 2;
          continue;
        }
        if (marker === 0x01 || marker === 0xff) {
          offset += 2;
          continue;
        }
        const length = buf.readUInt16BE(offset + 2);
        const isSof =
          marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
        if (isSof) {
          return { width: buf.readUInt16BE(offset + 7), height: buf.readUInt16BE(offset + 5) };
        }
        offset += 2 + length;
      }
    }
  } catch {
    return null;
  }
  return null;
}

const problems = [];
const warnings = [];
const noindexUrls = new Set();
const indexableUrls = new Set();
const files = walk(DIST);

for (const file of files) {
  const url = toUrl(file);
  const html = fs.readFileSync(file, 'utf8');
  const head = headOf(html);
  const robots = metaContent(head, 'robots')[0] || '';
  if (robots.startsWith('noindex')) {
    noindexUrls.add(url);
    continue;
  }
  indexableUrls.add(url);

  for (const property of REQUIRED) {
    if (metaContent(head, property).length === 0) problems.push(`${url}: missing ${property}`);
  }

  const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
  if (!title) problems.push(`${url}: missing <title>`);
  else if (title.length > 70) warnings.push(`${url}: title ${title.length} chars`);

  const description = metaContent(head, 'description')[0] || '';
  if (!description) problems.push(`${url}: missing description`);
  else if (description.length < 50) warnings.push(`${url}: description ${description.length} chars`);
  else if (description.length > 200) problems.push(`${url}: description ${description.length} chars`);

  const canonical = (head.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i) || [])[1];
  if (!canonical) problems.push(`${url}: missing canonical`);
  else {
    const expected = SITE + url;
    if (canonical !== expected) problems.push(`${url}: canonical ${canonical} (expected ${expected})`);
    const ogUrl = metaContent(head, 'og:url')[0];
    if (ogUrl !== canonical) problems.push(`${url}: og:url does not match canonical`);
  }

  const image = metaContent(head, 'og:image')[0];
  if (image) {
    if (!/^https?:\/\//.test(image)) problems.push(`${url}: og:image is not absolute`);
    if (/\.svg($|\?)/i.test(image)) problems.push(`${url}: og:image is SVG`);
    const imageType = metaContent(head, 'og:image:type')[0];
    const expectedType = /\.jpe?g($|\?)/i.test(image)
      ? 'image/jpeg'
      : /\.webp($|\?)/i.test(image)
        ? 'image/webp'
        : /\.gif($|\?)/i.test(image)
          ? 'image/gif'
          : 'image/png';
    if (imageType !== expectedType) {
      problems.push(`${url}: og:image:type ${imageType} != ${expectedType}`);
    }
    if (metaContent(head, 'twitter:image')[0] !== image) {
      problems.push(`${url}: twitter:image does not match og:image`);
    }
    const local = image.startsWith(SITE + '/') ? path.join(PUBLIC, image.slice(SITE.length + 1)) : null;
    if (local) {
      if (!fs.existsSync(local)) {
        problems.push(`${url}: og:image file missing (${image})`);
      } else {
        const size = fs.statSync(local).size;
        if (size > MAX_IMAGE_BYTES) problems.push(`${url}: og:image is ${(size / 1048576).toFixed(1)} MB`);
        const actual = imageDimensions(local);
        const width = metaContent(head, 'og:image:width')[0];
        const height = metaContent(head, 'og:image:height')[0];
        if (!width || !height) problems.push(`${url}: missing og:image dimensions`);
        if (actual && width && Number(width) !== actual.width) {
          problems.push(`${url}: og:image:width ${width} != ${actual.width}`);
        }
        if (actual && height && Number(height) !== actual.height) {
          problems.push(`${url}: og:image:height ${height} != ${actual.height}`);
        }
      }
    }
  }

  const type = metaContent(head, 'og:type')[0];
  if (type === 'article' && !metaContent(head, 'article:published_time')[0]) {
    problems.push(`${url}: article without article:published_time`);
  }
  if (type === 'profile' && !metaContent(head, 'profile:first_name')[0]) {
    problems.push(`${url}: profile without profile:first_name`);
  }

  const hreflangs = [...head.matchAll(/<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"/gi)];
  const ogLocales = metaContent(head, 'og:locale:alternate');
  const localeCount = hreflangs.filter((m) => m[1] !== 'x-default').length;
  if (hreflangs.length === 0) problems.push(`${url}: missing hreflang alternates`);
  if (ogLocales.length !== Math.max(0, localeCount - 1)) {
    problems.push(`${url}: og:locale:alternate ${ogLocales.length} != ${Math.max(0, localeCount - 1)}`);
  }

  const jsonLd = head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script(?:\s[^>]*)?>/);
  if (!jsonLd) {
    problems.push(`${url}: missing JSON-LD`);
  } else {
    try {
      const data = JSON.parse(jsonLd[1]);
      const types = (data['@graph'] || []).map((node) => node['@type']);
      if (!types.includes('Organization')) problems.push(`${url}: JSON-LD has no Organization`);
      if (!types.includes('WebSite')) problems.push(`${url}: JSON-LD has no WebSite`);
      if (type === 'article' && !types.includes('Article')) problems.push(`${url}: JSON-LD has no Article`);
      if (type === 'profile' && !types.includes('Person')) problems.push(`${url}: JSON-LD has no Person`);
      if (type === 'website' && !types.some((t) => ['WebPage', 'CollectionPage', 'AboutPage', 'WebApplication'].includes(t))) {
        problems.push(`${url}: JSON-LD has no page entity`);
      }
    } catch {
      problems.push(`${url}: invalid JSON-LD`);
    }
  }
}

// robots.txt must be a real file, not unrendered Jekyll/Liquid.
const robotsPath = path.join(DIST, 'robots.txt');
if (!fs.existsSync(robotsPath)) {
  problems.push('robots.txt missing');
} else {
  const robots = fs.readFileSync(robotsPath, 'utf8');
  if (/\{\{|\{%|\bpermalink:|\blayout:/.test(robots)) {
    problems.push('robots.txt contains unrendered Jekyll markup');
  }
  if (!/^Sitemap:\s+https:\/\/www\.wombat-gov\.dev\/sitemap\.xml$/m.test(robots)) {
    problems.push('robots.txt has no absolute Sitemap directive');
  }
}

// Sitemap URLs must resolve, and noindex pages must stay out of it.
const sitemapPath = path.join(DIST, 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  problems.push('sitemap.xml missing');
} else {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  for (const loc of locs) {
    if (!loc.startsWith(SITE + '/')) {
      problems.push(`sitemap: non-absolute URL ${loc}`);
      continue;
    }
    const url = loc.slice(SITE.length);
    if (noindexUrls.has(url)) problems.push(`sitemap: noindex page listed ${url}`);
    const target = url.endsWith('/') ? path.join(DIST, url.slice(1), 'index.html') : path.join(DIST, url.slice(1));
    if (!fs.existsSync(target)) problems.push(`sitemap: missing page ${url}`);
  }
  if (locs.length === 0) problems.push('sitemap.xml is empty');
  const sitemapSet = new Set(locs.map((loc) => loc.slice(SITE.length)));
  for (const url of indexableUrls) {
    if (!sitemapSet.has(url)) problems.push(`sitemap: indexable page missing ${url}`);
  }
}

const uniqueProblems = [...new Set(problems)];
console.log(`Checked ${files.length} HTML file(s).`);
console.log(`Problems: ${uniqueProblems.length}; warnings: ${warnings.length}`);
for (const problem of uniqueProblems.slice(0, 60)) console.log('  ✗ ' + problem);
if (uniqueProblems.length > 60) console.log(`  ... ${uniqueProblems.length - 60} more`);
for (const warning of warnings.slice(0, 15)) console.log('  ! ' + warning);
if (warnings.length > 15) console.log(`  ... ${warnings.length - 15} more warnings`);
process.exitCode = uniqueProblems.length ? 1 : 0;
