import {
  LOCALES,
  routes as legacyRoutes,
  routeMeta as legacyMeta,
  type Locale,
  type RouteId,
} from '../i18n/routes';
import { componentRoutes } from './component-routes';
import { redirectRoutes } from './redirect-routes';
import { META_OVERRIDES } from './meta-overrides';
import { SITE } from '../i18n/ui';
import postsData from '../data/posts.json';
import type { Post, StaffMember } from '../data/posts';
import staffPagesData from '../data/staff-pages.json';
import staffData from '../data/staff.json';

export type RegistryKind =
  | 'legacy'
  | 'page'
  | 'app'
  | 'redirect'
  | 'post'
  | 'staff'
  | 'blog-category'
  | 'blog-index'
  | 'archive';

export interface PageMeta {
  title: string;
  description: string;
  /** Optional title/description when the visible copy is too long or too short. */
  seoTitle?: string;
  seoDescription?: string;
  image: string;
  noindex: boolean;
  redirectTo: string;
  layout: string;
}

export interface RegistryEntry {
  id: string;
  kind: RegistryKind;
  locales: Partial<Record<Locale, string>>;
  meta: Partial<Record<Locale, PageMeta>>;
  component?: string;
  enabled: boolean;
}

const ENABLED_GROUPS = new Set<string>(['cloud', 'compliance', 'personas', 'contributors', 'blog', 'apps']);
const ENABLED_IDS = new Set<string>(['trust', 'sovereignty', 'swiss-market', 'newsletter', 'brand']);

const entries: RegistryEntry[] = [];

// The 47 extracted routes.
for (const ref of Object.keys(legacyRoutes) as RouteId[]) {
  const locales = legacyRoutes[ref];
  const meta: Partial<Record<Locale, PageMeta>> = {};
  let kind: RegistryKind = 'legacy';
  for (const lang of LOCALES) {
    const value = legacyMeta[ref]?.[lang];
    if (!value) continue;
    const override = META_OVERRIDES[ref]?.[lang];
    meta[lang] = {
      title: override?.title ?? value.title,
      description: value.description,
      ...(override?.seoTitle ? { seoTitle: override.seoTitle } : {}),
      ...(override?.description ? { seoDescription: override.description } : {}),
      image: value.image,
      // The translation coverage report is an internal QA page.
      noindex: ref === 'translations' ? true : value.noindex,
      redirectTo: value.redirectTo,
      layout: value.layout,
    };
    if (value.layout === 'redirect') kind = 'redirect';
  }
  entries.push({ id: ref, kind, locales, meta, enabled: true });
}

// Component pages. Disabled until their component exists.
for (const route of componentRoutes) {
  const meta: Partial<Record<Locale, PageMeta>> = {};
  for (const [lang, value] of Object.entries(route.meta)) {
    const locale = lang as Locale;
    const override = META_OVERRIDES[route.id]?.[locale];
    meta[locale] = {
      title: override?.title ?? value.title,
      description: value.description,
      ...(override?.seoTitle ? { seoTitle: override.seoTitle } : {}),
      ...(override?.description ? { seoDescription: override.description } : {}),
      image: value.image,
      noindex: false,
      redirectTo: '',
      layout: 'page',
    };
  }
  entries.push({
    id: route.id,
    kind: route.kind === 'app' ? 'app' : 'page',
    locales: route.locales,
    meta,
    component: route.component,
    enabled: ENABLED_GROUPS.has(route.group) || ENABLED_IDS.has(route.id),
  });
}

// Staff pages, grouped by member slug.
interface StaffPage { slug: string; lang: string; url: string; title: string; description: string; body: string; }
const staffPages = staffPagesData as StaffPage[];
const staffMembers = new Map((staffData as StaffMember[]).map((member) => [member.slug, member]));
const staffGroups = new Map<string, StaffPage[]>();
for (const page of staffPages) {
  if (!staffGroups.has(page.slug)) staffGroups.set(page.slug, []);
  staffGroups.get(page.slug)!.push(page);
}
for (const [slug, group] of staffGroups) {
  const locales: Partial<Record<Locale, string>> = {};
  const meta: Partial<Record<Locale, PageMeta>> = {};
  const member = staffMembers.get(slug);
  for (const page of group) {
    const lang = page.lang as Locale;
    locales[lang] = page.url;
    const role = lang === 'de' ? member?.position : member?.positionEn || member?.position;
    const bio = lang === 'de' ? member?.blurb : member?.blurbEn || member?.blurb;
    meta[lang] = {
      title: member ? `${member.name}${role ? ` — ${role}` : ''}` : page.title,
      description: bio || page.description,
      image: member?.image || SITE.logo,
      noindex: false,
      redirectTo: '',
      layout: 'staff_member_page',
    };
  }
  entries.push({ id: `staff:${slug}`, kind: 'staff', locales, meta, enabled: true });
}

// Posts, grouped by translation key so EN/DE share one route entry.
const posts = postsData as Post[];
const postGroups = new Map<string, Post[]>();
for (const post of posts) {
  const key = post.translationKey || post.slug;
  if (!postGroups.has(key)) postGroups.set(key, []);
  postGroups.get(key)!.push(post);
}
for (const [key, group] of postGroups) {
  const locales: Partial<Record<Locale, string>> = {};
  const meta: Partial<Record<Locale, PageMeta>> = {};
  for (const post of group) {
    const lang = post.lang as Locale;
    const override = META_OVERRIDES[`post:${key}`]?.[lang];
    locales[lang] = post.url;
    meta[lang] = {
      title: post.title,
      description: post.description,
      ...(override?.seoTitle ? { seoTitle: override.seoTitle } : {}),
      ...(override?.description ? { seoDescription: override.description } : {}),
      image: post.image || SITE.logo,
      noindex: false,
      redirectTo: '',
      layout: 'post',
    };
  }
  entries.push({ id: `post:${key}`, kind: 'post', locales, meta, enabled: true });
}

// Legacy redirects not covered by the 47 extracted routes.
for (const route of redirectRoutes) {
  entries.push({
    id: route.id,
    kind: 'redirect',
    locales: { [route.lang]: route.url },
    meta: {
      [route.lang]: {
        title: '',
        description: '',
        image: SITE.logo,
        noindex: true,
        redirectTo: route.redirectTo,
        layout: 'redirect',
      },
    },
    enabled: route.enabled,
  });
}

// Guard against two entries emitting the same URL.
const seen = new Map<string, string>();
for (const entry of entries) {
  for (const url of Object.values(entry.locales)) {
    if (!url) continue;
    if (seen.has(url)) {
      throw new Error(`Duplicate registry URL ${url}: ${seen.get(url)} and ${entry.id}`);
    }
    seen.set(url, entry.id);
  }
}

export const registryEntries: RegistryEntry[] = entries;
export const enabledEntries: RegistryEntry[] = entries.filter((entry) => entry.enabled);

export const entryById = new Map(entries.map((entry) => [entry.id, entry]));

export const pathToEntry = new Map<string, RegistryEntry>();
for (const entry of entries) {
  for (const url of Object.values(entry.locales)) {
    if (url) pathToEntry.set(url, entry);
  }
}

export function localesFor(entry: RegistryEntry): Locale[] {
  return LOCALES.filter((lang) => Boolean(entry.locales[lang]));
}

export function canonicalLocale(entry: RegistryEntry): Locale {
  return entry.locales.en ? 'en' : localesFor(entry)[0] ?? 'en';
}

export function alternatesFor(entry: RegistryEntry): Partial<Record<Locale, string>> {
  return { ...entry.locales };
}

export function urlFor(entry: RegistryEntry, lang: Locale): string | undefined {
  return entry.locales[lang];
}
