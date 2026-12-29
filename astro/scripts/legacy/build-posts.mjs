#!/usr/bin/env node
/**
 * Builds post/staff data for the Astro blog and staff pages.
 * Post bodies are the rendered article content from _site; metadata comes from
 * the Markdown front matter. This keeps Markdown/Liquid rendering parity while
 * the visual chrome is Astro components.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASTRO = path.resolve(__dirname, '..');
const ROOT = path.resolve(ASTRO, '..');
const SITE = path.join(ROOT, '_site');
const OUT = path.join(ASTRO, 'src', 'data');

const TRANSLATION_KEYS = {
  'waf-a-new-approach': 'waf-new-approach',
  'waf-ein-neuer-ansatz': 'waf-new-approach',
  'waf2p-because-best-practices-sometimes-arent': 'best-practices',
  'waf2p-weil-best-practices-manchmal-keine-sind': 'best-practices',
  '60-days-to-frankfurt': '60-days',
  '60-tage-bis-frankfurt': '60-days',
  'exit-is-not-freedom': 'exit-sovereignty',
  'exit-ist-flucht': 'exit-sovereignty',
  'wombat-the-new-voice-of-wafpp': 'wombat-rebrand',
  'wombat-die-neue-stimme-von-wafpp': 'wombat-rebrand',
};

function readFrontMatter(file) {
  const text = fs.readFileSync(file, 'utf8');
  const end = text.indexOf('\n---', 3);
  const fm = yaml.load(text.slice(3, end).trim()) || {};
  const body = text.slice(end + 4).trim();
  return { fm, body };
}

function isoDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return date.toISOString().slice(0, 10);
}

function urlFor(fm, fileSlug) {
  const date = new Date(fm.date);
  const yyyy = String(date.getUTCFullYear());
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const categories = Array.isArray(fm.categories) ? fm.categories : [];
  return `/${categories.join('/')}/${yyyy}/${mm}/${dd}/${fileSlug}/`;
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

function textOf(html) {
  return decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function markdownBlockText(markdown) {
  const block = markdown.split(/\n\s*\n/)[0] ?? '';
  return block
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .replace(/'/g, '’')
    .trim();
}

function excerptOf(source, limit = 150) {
  const text = source ? textOf(source) : '';
  return text.length > limit ? text.slice(0, limit - 3) + '...' : text;
}


function renderArticle(url) {
  const file = path.join(SITE, url.slice(1), 'index.html');
  if (!fs.existsSync(file)) throw new Error(`Missing rendered post: ${file}`);
  const html = fs.readFileSync(file, 'utf8');
  const match = html.match(/<article\b[^>]*class=["'][^"']*\bpst-prose\b[^"']*["'][^>]*>([\s\S]*?)<\/article>/i);
  if (!match) throw new Error(`No .pst-prose body in ${file}`);
  let body = match[1].trim();
  // Jekyll removes the first image from the article when it becomes the cover.
  body = body.replace(/<img\b[^>]*>/i, '');
  return body;
}

const posts = [];
for (const file of fs.readdirSync(path.join(ROOT, '_posts')).filter((name) => name.endsWith('.md') && !name.startsWith('_'))) {
  const { fm, body: markdownBody } = readFrontMatter(path.join(ROOT, '_posts', file));
  const fileSlug = file.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.md$/, '');
  const url = urlFor(fm, fileSlug);
  const body = renderArticle(url);
  posts.push({
    slug: fileSlug,
    lang: fm.lang ?? 'en',
    title: fm.title ?? '',
    description: fm.description ?? '',
    date: isoDate(fm.date),
    categories: Array.isArray(fm.categories) ? fm.categories : [],
    author: fm.author_staff_member ?? null,
    image: fm.image ?? null,
    url,
    body,
    excerpt: excerptOf(fm.excerpt ? String(fm.excerpt) : markdownBlockText(markdownBody), 150),
    excerpt170: excerptOf(fm.excerpt ? String(fm.excerpt) : markdownBlockText(markdownBody), 170),
    readTime: (() => {
      const html = fs.readFileSync(path.join(SITE, url.slice(1), 'index.html'), 'utf8');
      const match = html.match(/(\d+)\s+(?:min read|Min\. Lesezeit)/);
      return match ? Number(match[1]) : Math.floor(markdownBody.split(/\s+/).filter(Boolean).length / 200) + 1;
    })(),
    translationKey: fm.ref ?? TRANSLATION_KEYS[fileSlug] ?? fileSlug,
  });
}

const archiveHtml = fs.readFileSync(path.join(SITE, 'category/cloud/index.html'), 'utf8');
const archiveOrder = new Map();
for (const [index, match] of [...archiveHtml.matchAll(/<h3[^>]*class=["']post-card__title["'][^>]*>\s*<a[^>]*href=["']([^"']+)["']/g)].entries()) {
  archiveOrder.set(match[1], index);
}
for (const post of posts) post.archiveOrder = archiveOrder.get(post.url) ?? 999;

posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug.localeCompare(b.slug)));
fs.writeFileSync(path.join(OUT, 'posts.json'), JSON.stringify(posts, null, 2));

const staff = [];
for (const file of fs.readdirSync(path.join(ROOT, '_staff_members')).filter((name) => name.endsWith('.md') && !name.startsWith('_'))) {
  const { fm } = readFrontMatter(path.join(ROOT, '_staff_members', file));
  const slug = file.replace(/\.md$/, '');
  staff.push({
    slug,
    name: fm.name ?? slug,
    position: fm.position ?? '',
    positionEn: fm.position_en ?? '',
    image: fm.image_path ?? '',
    github: fm.github ?? '',
    blurb: fm.blurb ?? '',
    blurbEn: fm.blurb_en ?? '',
    title: fm.title ?? fm.name ?? slug,
    expertise: Array.isArray(fm.expertise) ? fm.expertise : [],
    social: Array.isArray(fm.social) ? fm.social : [],
  });
}
staff.sort((a, b) => a.slug.localeCompare(b.slug));
fs.writeFileSync(path.join(OUT, 'staff.json'), JSON.stringify(staff, null, 2));

// Feed order (site.posts order) for the generated Atom feed.
const feedHtml = fs.readFileSync(path.join(SITE, 'feed.xml'), 'utf8');
const feedOrder = new Map();
for (const [index, match] of [...feedHtml.matchAll(/<entry\b[^>]*>[\s\S]*?<link[^>]*href=["']([^"']+)["']/g)].entries()) {
  feedOrder.set(match[1].replace('https://www.wombat-gov.dev', ''), index);
}
for (const post of posts) post.feedOrder = feedOrder.get(post.url) ?? 999;
fs.writeFileSync(path.join(OUT, 'posts.json'), JSON.stringify(posts, null, 2));

// Staff page bodies: the profile layout is content-heavy; keep the rendered
// profile body and wrap it in the shared Astro layout.
const staffPages = [];
for (const member of staff) {
  for (const lang of ['en', 'de']) {
    const url = lang === 'de' ? `/de/staff_members/${member.slug}/` : `/staff_members/${member.slug}/`;
    const file = path.join(SITE, url.slice(1), 'index.html');
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, 'utf8');
    const main = html.match(/<main\b[^>]*\bid=["']main["'][^>]*>([\s\S]*?)<\/main>/i);
    if (!main) throw new Error(`No main in ${file}`);
    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1].replace(/\s*·\s*Wombat\s*$/, '').trim() ?? member.name;
    const description = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i)?.[1] ?? member.blurb;
    staffPages.push({ slug: member.slug, lang, url, title, description, body: main[1].trim() });
  }
}
fs.writeFileSync(path.join(OUT, 'staff-pages.json'), JSON.stringify(staffPages, null, 2));

// App pages: the control room and scorecard are self-contained vanilla apps.
const appPages = [];
for (const url of ['/wombat/', '/de/wombat/', '/wombatpass/scorecard/', '/de/wombatpass/scorecard/']) {
  const file = path.join(SITE, url.slice(1), 'index.html');
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  const main = html.match(/<main\b[^>]*\bid=["']main["'][^>]*>([\s\S]*?)<\/main>/i);
  if (!main) throw new Error(`No main in ${file}`);
  const lang = url.startsWith('/de/') ? 'de' : 'en';
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1].replace(/\s*·\s*Wombat\s*$/, '').trim() ?? '';
  const description = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i)?.[1] ?? '';
  appPages.push({ url, lang, title, description, body: main[1].trim() });
}
fs.writeFileSync(path.join(OUT, 'app-pages.json'), JSON.stringify(appPages, null, 2));

console.log(`posts: ${posts.length}`);
for (const post of posts) console.log(' ', post.lang, post.url);
console.log(`staff: ${staff.length}`);
