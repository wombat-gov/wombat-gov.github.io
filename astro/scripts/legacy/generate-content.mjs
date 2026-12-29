#!/usr/bin/env node
/**
 * Generates the Astro content layer from the rendered Jekyll site.
 *
 * For every logical route (front-matter `ref`) that exists in all supported
 * locales this produces:
 *   src/content/routes/<ref>/template.html      one visual template (shared)
 *   src/content/routes/<ref>/<lang>.json        localized strings + metadata
 *
 * If a locale's markup does not align 1:1 with English, that locale gets its
 * own template file (template.<lang>.html) so nothing is lost.
 *
 * It also generates the typed i18n dictionaries, route table, navigation,
 * footer and advent data, and the Sass entry point derived from css/screen.scss.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASTRO = path.resolve(__dirname, '..');
const ROOT = path.resolve(ASTRO, '..');
const SITE = path.join(ROOT, '_site');
const OUT = path.join(ASTRO, 'src');

const LOCALES = ['en', 'de', 'fr', 'nl', 'es', 'it', 'pl', 'pt'];
const SITE_URL = 'https://www.wombat-gov.dev';
const SITE_TITLE = 'Wombat';
const SITE_DESCRIPTION =
  'Wombat ist ein community-getriebenes, cloud-agnostisches Open-Source-Framework für Architektur, Security, Governance und Reifegradmodelle.';
const SITE_IMAGE = '/images/wombat-og.png';

const SKIP_DIRS = new Set([
  'node_modules', 'docs', 'vendor', 'astro', 'build', 'tmp', 'tests', 'test-results',
  'images', 'assets', 'css', 'js', 'badges', 'supplemental-ui', 'diagrams',
  'downloads', 'staff_members',
]);

const TOKEN_PREFIX = '@@I18N:';
const TOKEN_RE = /@@I18N:([^@]+)@@/g;
// Attributes whose values are locale-specific and belong in the data layer.
// URLs are included so one shared template can carry each locale's own links.
const LOCALIZABLE_ATTRS = new Set([
  'alt', 'title', 'aria-label', 'placeholder',
  'href', 'src', 'srcset', 'poster', 'action', 'data-src',
  'data-title', 'data-label',
]);

function log(...args) {
  console.log('[generate]', ...args);
}

function readFrontMatter(file) {
  const text = fs.readFileSync(file, 'utf8');
  if (!text.startsWith('---')) return null;
  const end = text.indexOf('\n---', 3);
  if (end === -1) return null;
  const raw = text.slice(3, end).trim();
  let data = {};
  try {
    data = yaml.load(raw) || {};
  } catch (error) {
    log('YAML error in', file, String(error.message));
    return null;
  }
  return { data, body: text.slice(end + 4) };
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function urlFromSource(file, data) {
  if (data.permalink) return String(data.permalink);
  const relative = path.relative(ROOT, file).split(path.sep).join('/');
  if (relative === 'index.html') return '/';
  if (relative.endsWith('/index.html')) return '/' + relative.slice(0, -'index.html'.length);
  return '/' + relative;
}

function langFromSource(file, data) {
  if (data.lang) return String(data.lang);
  const first = path.relative(ROOT, file).split(path.sep)[0];
  return LOCALES.includes(first) ? first : 'en';
}

/** Discover pages and keep only refs that exist in every locale. */
function discover() {
  const pages = [];
  for (const file of walk(ROOT)) {
    const fm = readFrontMatter(file);
    if (!fm) continue;
    const data = fm.data || {};
    if (!data.ref) continue;
    const lang = langFromSource(file, data);
    if (!LOCALES.includes(lang)) continue;
    pages.push({
      file,
      ref: String(data.ref),
      lang,
      url: urlFromSource(file, data),
      layout: data.layout ? String(data.layout) : '',
      title: data.title == null ? '' : String(data.title),
      description: data.description == null ? '' : String(data.description),
      image: data.image == null ? '' : String(data.image),
      redirectTo: data.redirect_to == null ? '' : String(data.redirect_to),
      noindex: data.noindex === true || data.sitemap === false,
    });
  }

  const byRef = new Map();
  for (const page of pages) {
    if (!byRef.has(page.ref)) byRef.set(page.ref, new Map());
    const entry = byRef.get(page.ref);
    // Redirect stubs can collide with a real page sharing the ref; keep the
    // first non-redirect source, otherwise the first one.
    const existing = entry.get(page.lang);
    if (!existing || (existing.layout === 'redirect' && page.layout !== 'redirect')) {
      entry.set(page.lang, page);
    }
  }

  const core = new Map();
  for (const [ref, entries] of byRef) {
    if (LOCALES.every((l) => entries.has(l))) core.set(ref, entries);
  }
  return core;
}

function renderedFile(url) {
  if (url === '/') return path.join(SITE, 'index.html');
  if (url.endsWith('/')) return path.join(SITE, url.slice(1), 'index.html');
  return path.join(SITE, url.slice(1));
}

function stripComments(html) {
  let output = '';
  let offset = 0;
  while (offset < html.length) {
    const start = html.indexOf('<!--', offset);
    if (start === -1) {
      output += html.slice(offset);
      break;
    }
    output += html.slice(offset, start);
    const end = html.indexOf('-->', start + 4);
    // Drop an unclosed trailing comment completely.
    if (end === -1) break;
    offset = end + 3;
  }
  return output;
}

function extractMain(html) {
  const match = html.match(/<main\b[^>]*\bid=["']main["'][^>]*>([\s\S]*?)<\/main>/i);
  let body = match ? match[1] : '';
  // Drop the translation-coverage notice if present.
  body = body.replace(/<div\b[^>]*class=["'][^"']*\btranslation-notice\b[^"']*["'][^>]*>[\s\S]*?<\/div>\s*/i, '');
  // Comments are not user-facing and are often translated; drop them so one
  // template can serve every locale.
  body = stripComments(body);
  return body.trim();
}

function extractScripts(body) {
  const scripts = [];
  let cleaned = body;
  const paired = /<script\b[^>]*>[\s\S]*?<\/script(?:\s[^>]*)?>/i;
  let match;
  while ((match = paired.exec(cleaned))) {
    scripts.push(match[0].trim());
    cleaned = cleaned.slice(0, match.index) + cleaned.slice(match.index + match[0].length);
  }
  // A malformed, unclosed script would otherwise swallow the template.
  cleaned = cleaned.replace(/<script\b[^>]*>[\s\S]*$/i, '');
  return { cleaned, scripts };
}

function hasLetter(value) {
  return /\p{L}/u.test(value);
}

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

function sanitizeKeyPart(value) {
  return String(value).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80);
}

function tagDescriptor(tag, name) {
  const id = tag.match(/\sid=["']([^"']+)["']/i);
  const classes = tag.match(/\sclass=["']([^"']+)["']/i);
  return {
    name,
    id: id ? id[1] : '',
    cls: classes ? classes[1].trim().split(/\s+/)[0] : '',
  };
}

function baseKey(desc, suffix) {
  let key = sanitizeKeyPart(desc.name || 'el');
  if (desc.id) key += '#' + sanitizeKeyPart(desc.id);
  if (desc.cls) key += '.' + sanitizeKeyPart(desc.cls);
  return `${key}:${suffix}`;
}

/**
 * Splits HTML into a template (with @@I18N:<key>@@ markers) and a keyed map of
 * raw values. Keys are derived from the element (tag, id, first class) and the
 * slot kind, e.g. "h1.wf6-hero__title:text#1" or "a.wf6-btn--pill:attr-href#1".
 * Code blocks and script/style content stay verbatim.
 */
function tokenize(html) {
  const values = {};
  const counts = new Map();
  const stack = [];
  let out = '';
  let i = 0;
  let verbatim = 0; // depth inside pre/code/script/style

  function context() {
    for (let index = stack.length - 1; index >= 0; index -= 1) {
      if (stack[index].id || stack[index].cls) return stack[index];
    }
    return stack[stack.length - 1] || { name: 'root', id: '', cls: '' };
  }

  function addValue(base, value) {
    const count = (counts.get(base) || 0) + 1;
    counts.set(base, count);
    const key = `${base}#${count}`;
    values[key] = value;
    return `${TOKEN_PREFIX}${key}@@`;
  }

  function addText(raw) {
    if (verbatim > 0) { out += raw; return; }
    if (!hasLetter(raw)) { out += raw; return; }
    const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!match) { out += raw; return; }
    const [, lead, core, trail] = match;
    if (!core || !hasLetter(core)) { out += raw; return; }
    out += lead + addValue(baseKey(context(), 'text'), core) + trail;
  }

  function rewriteTag(tag, desc) {
    if (!/^<[a-zA-Z]/.test(tag)) return tag;
    return tag.replace(
      /(\s)([:\w-]+)(\s*=\s*)("([^"]*)"|'([^']*)'|([^\s>]+))/g,
      (whole, space, name, eq, _quoted, dq, sq, bare) => {
        if (!LOCALIZABLE_ATTRS.has(name.toLowerCase())) return whole;
        const value = dq ?? sq ?? bare ?? '';
        if (!value || !hasLetter(value)) return whole;
        const key = addValue(baseKey(desc, `attr-${name.toLowerCase()}`), value);
        const quote = dq !== undefined ? '"' : sq !== undefined ? "'" : '"';
        return `${space}${name}${eq}${quote}${key}${quote}`;
      }
    );
  }

  while (i < html.length) {
    if (html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i + 4);
      const stop = end === -1 ? html.length : end + 3;
      out += html.slice(i, stop);
      i = stop;
      continue;
    }

    if (html[i] === '<') {
      let j = i + 1;
      let quote = null;
      while (j < html.length) {
        const ch = html[j];
        if (quote) {
          if (ch === quote) quote = null;
        } else if (ch === '"' || ch === "'") {
          quote = ch;
        } else if (ch === '>') {
          break;
        }
        j += 1;
      }
      if (j >= html.length) { out += html.slice(i); break; }
      const tag = html.slice(i, j + 1);
      const nameMatch = tag.match(/^<\/?\s*([a-zA-Z][\w:-]*)/);
      const name = nameMatch ? nameMatch[1].toLowerCase() : '';
      const closing = /^<\//.test(tag);
      const selfClosing = /\/>$/.test(tag);
      const desc = tagDescriptor(tag, name);

      const skipTags = new Set(['script', 'style', 'pre', 'code']);
      if (skipTags.has(name)) {
        if (closing) verbatim = Math.max(0, verbatim - 1);
        else if (!selfClosing) verbatim += 1;
      }
      out += verbatim > 0 || skipTags.has(name) ? tag : rewriteTag(tag, desc);
      i = j + 1;

      if (closing) {
        const at = stack.map((entry) => entry.name).lastIndexOf(name);
        if (at !== -1) stack.splice(at, 1);
      } else if (!selfClosing && !VOID_TAGS.has(name)) {
        stack.push(desc);
      }
      continue;
    }

    let j = html.indexOf('<', i);
    if (j === -1) j = html.length;
    addText(html.slice(i, j));
    i = j;
  }

  return { template: out, values };
}

function normalizeTemplate(template) {
  return template.replace(TOKEN_RE, '@');
}

function sameKeys(left, right) {
  const a = Object.keys(left);
  const b = Object.keys(right);
  return a.length === b.length && a.every((key, index) => key === b[index]);
}

/**
 * Comparison key for locale alignment. Ignores presentational attributes that
 * may be added/removed between translations (they do not change structure).
 */
function alignmentKey(template) {
  return normalizeTemplate(template)
    .replace(
      /\s(?:width|height|loading|decoding|fetchpriority|sizes)(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?/gi,
      ''
    )
    .replace(/\s+/g, ' ');
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function write(file, contents) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, contents);
}

function json(value) {
  return JSON.stringify(value, null, 2);
}

function firstImage(body) {
  const match = body.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i);
  if (!match) return '';
  const src = match[1];
  if (!src || src.startsWith('data:') || src.includes('{{') || src.includes('{%')) return '';
  return src.startsWith('/') || src.includes('://') ? src : '/' + src;
}

function collectKeys(obj, prefix = '') {
  const keys = [];
  for (const [key, value] of Object.entries(obj || {})) {
    const next = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) keys.push(...collectKeys(value, next));
    else keys.push(next);
  }
  return keys;
}

function hasKey(obj, dotted) {
  let current = obj;
  for (const part of dotted.split('.')) {
    if (!current || typeof current !== 'object' || !(part in current)) return false;
    current = current[part];
  }
  return true;
}

function deepMerge(base, override) {
  if (Array.isArray(base) || Array.isArray(override)) return override ?? base;
  if (base && override && typeof base === 'object' && typeof override === 'object') {
    const result = { ...base };
    for (const [key, value] of Object.entries(override)) result[key] = deepMerge(base[key], value);
    return result;
  }
  return override === undefined ? base : override;
}

function main() {
  if (!fs.existsSync(SITE)) {
    console.error(`Missing ${SITE}. Run "bundle exec jekyll build" first.`);
    process.exit(1);
  }

  const pages = discover();
  const refs = [...pages.keys()].sort((a, b) => a.localeCompare(b));
  log(`Found ${refs.length} routes present in all ${LOCALES.length} locales.`);

  const routes = {};
  const meta = {};
  const redirects = [];
  const failures = [];
  let rawTemplates = 0;
  let sharedTemplates = 0;

  for (const ref of refs) {
    const entries = pages.get(ref);
    const perLang = {};
    const metaPerLang = {};
    const bodies = new Map();
    const scriptsPerLang = {};

    for (const lang of LOCALES) {
      const page = entries.get(lang);
      const file = renderedFile(page.url);
      if (!fs.existsSync(file)) {
        failures.push(`${ref}/${lang}: missing rendered page ${path.relative(ROOT, file)}`);
        continue;
      }
      const html = fs.readFileSync(file, 'utf8');
      const { cleaned, scripts } = extractScripts(extractMain(html));
      bodies.set(lang, cleaned);
      scriptsPerLang[lang] = scripts;
      perLang[lang] = page.url;
      metaPerLang[lang] = {
        title: page.title,
        description: page.description || '',
        image: page.image || firstImage(cleaned) || SITE_IMAGE,
        noindex: page.noindex || page.layout === 'redirect' || ref === '404',
        redirectTo: page.redirectTo,
        layout: page.layout,
      };
    }

    if (!bodies.has('en')) {
      failures.push(`${ref}: no English page`);
      continue;
    }

    routes[ref] = perLang;
    meta[ref] = metaPerLang;

    const isRedirect = LOCALES.every((l) => (metaPerLang[l]?.layout === 'redirect') || !metaPerLang[l]);
    if (isRedirect) {
      redirects.push(ref);
      for (const lang of Object.keys(perLang)) {
        write(
          path.join(OUT, 'content', 'routes', ref, `${lang}.json`),
          json({ values: {}, scripts: [], redirectTo: metaPerLang[lang].redirectTo || '/', raw: true, ...metaPerLang[lang] })
        );
      }
      continue;
    }

    const canonical = tokenize(bodies.get('en'));
    const canonicalNorm = alignmentKey(canonical.template);
    const dir = path.join(OUT, 'content', 'routes', ref);
    let shared = false;

    for (const lang of Object.keys(perLang)) {
      const body = bodies.get(lang);
      if (body === undefined) continue;
      const localized = tokenize(body);
      const aligned =
        lang === 'en' ||
        (alignmentKey(localized.template) === canonicalNorm &&
          sameKeys(canonical.values, localized.values));
      if (aligned) shared = true;
      write(
        path.join(dir, `${lang}.json`),
        json({
          values: localized.values,
          scripts: scriptsPerLang[lang] || [],
          raw: !aligned,
          ...metaPerLang[lang],
        })
      );
      if (!aligned) {
        write(path.join(dir, `template.${lang}.html`), localized.template);
        rawTemplates += 1;
      }
    }

    if (shared) {
      write(path.join(dir, 'template.html'), canonical.template);
      sharedTemplates += 1;
    }
  }

  log(`Templates: ${sharedTemplates} shared, ${rawTemplates} locale-specific.`);
  if (failures.length) {
    log(`WARN ${failures.length} page issues:`);
    for (const failure of failures.slice(0, 20)) log(' -', failure);
  }

  write(
    path.join(OUT, 'i18n', 'routes.ts'),
    `// Generated by scripts/generate-content.mjs — do not edit by hand.\n` +
      `export const LOCALES = ${json(LOCALES)} as const;\n` +
      `export type Locale = (typeof LOCALES)[number];\n` +
      `export type RouteId = ${refs.map((r) => JSON.stringify(r)).join(' | ') || 'never'};\n\n` +
      `export const routes: Record<RouteId, Partial<Record<Locale, string>>> = ${json(routes)};\n\n` +
      `export const routeMeta: Record<RouteId, Partial<Record<Locale, RouteMeta>>> = ${json(meta)};\n\n` +
      `export const redirectRoutes: RouteId[] = ${json(redirects)};\n\n` +
      `export interface RouteMeta {\n` +
      `  title: string;\n  description: string;\n  image: string;\n  noindex: boolean;\n` +
      `  redirectTo: string;\n  layout: string;\n}\n\n` +
      `export const enPathToRoute: Record<string, RouteId> = ${json(
        Object.fromEntries(Object.entries(routes).map(([ref, langs]) => [langs.en, ref]))
      )};\n`
  );

  // ---- i18n dictionaries -------------------------------------------------
  const i18n = yaml.load(fs.readFileSync(path.join(ROOT, '_data', 'i18n.yml'), 'utf8'));
  const enKeys = collectKeys(i18n.en);
  const fallbacks = {};
  for (const lang of LOCALES) {
    const missing = enKeys.filter((key) => !hasKey(i18n[lang], key));
    if (missing.length) fallbacks[lang] = missing;
  }

  write(
    path.join(OUT, 'i18n', 'en.ts'),
    `// Generated from _data/i18n.yml — do not edit by hand.\n` +
      `export const en = ${json(i18n.en)};\n` +
      `export type Dictionary = typeof en;\n`
  );

  for (const lang of LOCALES.filter((l) => l !== 'en')) {
    const merged = deepMerge(i18n.en, i18n[lang]);
    write(
      path.join(OUT, 'i18n', `${lang}.ts`),
      `// Generated from _data/i18n.yml — do not edit by hand.\n` +
        `// Keys missing upstream fall back to English; see translation-fallbacks.json.\n` +
        `import type { Dictionary } from './en';\n` +
        `const ${lang} = ${json(merged)};\n` +
        `// Compile-time check: missing keys or wrong value types fail here.\n` +
        `const _check: Dictionary = ${lang};\n` +
        `void _check;\n` +
        `export { ${lang} };\n`
    );
  }

  write(
    path.join(OUT, 'i18n', 'translation-fallbacks.json'),
    json(fallbacks)
  );

  write(
    path.join(OUT, 'i18n', 'index.ts'),
    `import { en, type Dictionary } from './en';\n` +
      LOCALES.filter((l) => l !== 'en')
        .map((l) => `import { ${l} } from './${l}';`)
        .join('\n') +
      `\n\nimport type { Locale } from './routes';\n\n` +
      `export const dictionaries: Record<Locale, Dictionary> = { en, ${LOCALES.filter((l) => l !== 'en').join(', ')} };\n` +
      `export type { Dictionary };\n` +
      `export function useTranslations(lang: Locale): Dictionary {\n` +
      `  return dictionaries[lang] ?? dictionaries.en;\n` +
      `}\n`
  );

  // ---- navigation / footer / advent / pillars ----------------------------
  const navigation = yaml.load(fs.readFileSync(path.join(ROOT, '_data', 'navigation.yml'), 'utf8'));
  write(path.join(OUT, 'data', 'navigation.json'), json(navigation));

  const footerEn = yaml.load(fs.readFileSync(path.join(ROOT, '_data', 'footer_en.yml'), 'utf8'));
  const footerDe = yaml.load(fs.readFileSync(path.join(ROOT, '_data', 'footer_de.yml'), 'utf8'));
  write(path.join(OUT, 'data', 'footer-en.json'), json(footerEn));
  write(path.join(OUT, 'data', 'footer-de.json'), json(footerDe));

  const adventDir = path.join(ROOT, '_data', 'advent');
  const advent = {};
  for (const file of fs.readdirSync(adventDir).filter((f) => f.endsWith('.yml'))) {
    const lang = path.basename(file, '.yml');
    advent[lang] = yaml.load(fs.readFileSync(path.join(adventDir, file), 'utf8'));
  }
  write(path.join(OUT, 'data', 'advent.json'), json(advent));

  const pillars = yaml.load(fs.readFileSync(path.join(ROOT, '_data', 'pillars.yml'), 'utf8'));
  write(path.join(OUT, 'data', 'pillars.json'), json(pillars));

  const conferences = yaml.load(fs.readFileSync(path.join(ROOT, '_data', 'conferences.yml'), 'utf8'));
  write(path.join(OUT, 'data', 'conferences.json'), json(conferences));

  write(
    path.join(OUT, 'data', 'site.json'),
    json({ url: SITE_URL, title: SITE_TITLE, description: SITE_DESCRIPTION, image: SITE_IMAGE })
  );

  // ---- Sass entry point --------------------------------------------------
  const screen = fs.readFileSync(path.join(ROOT, 'css', 'screen.scss'), 'utf8');
  const sassEntry = screen.replace(/^---\s*\n---\s*\n?/, '');
  write(path.join(OUT, 'styles', 'site.scss'), `// Derived from css/screen.scss — generated.\n${sassEntry}`);

  log(`Wrote dictionaries, routes, data and styles to ${path.relative(ROOT, OUT)}.`);
  if (Object.keys(fallbacks).length) {
    log('English fallbacks:', Object.entries(fallbacks).map(([l, k]) => `${l}:${k.length}`).join(' '));
  }
}

main();
