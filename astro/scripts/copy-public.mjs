#!/usr/bin/env node
/**
 * Post-build step: GitHub Pages expects 404.html, while Astro emits the
 * catch-all 404 routes as directories. Everything else (images, assets,
 * downloads, badges, feed, sitemap) is already handled by Astro public assets
 * or generated endpoints.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');

if (!fs.existsSync(DIST)) {
  console.error('Missing dist/. Run "astro build" first.');
  process.exit(1);
}

for (const lang of ['en', 'de', 'fr', 'nl', 'es', 'it', 'pl', 'pt']) {
  const dir = lang === 'en' ? path.join(DIST, '404') : path.join(DIST, lang, '404');
  const index = path.join(dir, 'index.html');
  if (!fs.existsSync(index)) continue;
  const target = lang === 'en' ? path.join(DIST, '404.html') : path.join(DIST, lang, '404.html');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(index, target);
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log('[copy-public] 404.html files relocated.');
