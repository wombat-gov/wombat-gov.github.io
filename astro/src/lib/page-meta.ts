import fs from 'node:fs';
import path from 'node:path';
import { LOCALES, type Locale } from '../i18n/routes';
import { OG_LOCALES, SITE } from '../i18n/ui';
import type { PageMeta } from '../routes/registry';
import { readImageDimensions } from './image-size';

export type OgType = 'website' | 'article' | 'profile';

export interface ArticleMeta {
  publishedTime?: string;
  modifiedTime?: string;
  authorName?: string;
  authorUrl?: string;
  section?: string;
  tags?: string[];
  imageAlt?: string;
}

export interface ProfileMeta {
  firstName: string;
  lastName: string;
  username?: string;
  jobTitle?: string;
  imageAlt?: string;
  sameAs?: string[];
}

export interface SeoInput {
  lang: Locale;
  path: string;
  meta: PageMeta;
  alternates: Partial<Record<Locale, string>>;
  fallbackDescription?: string;
  ogType?: OgType;
  article?: ArticleMeta;
  profile?: ProfileMeta;
}

export interface SeoResult {
  displayTitle: string;
  title: string;
  description: string;
  canonical: string;
  image: string;
  imageType: string;
  imageWidth?: number;
  imageHeight?: number;
  imageAlt: string;
  alternates: Array<{ lang: Locale; href: string }>;
  xDefault: string;
  ogLocale: string;
  ogLocaleAlternates: string[];
  ogType: OgType;
  robots: string;
  noindex: boolean;
  twitterCard: 'summary' | 'summary_large_image';
  article?: ArticleMeta;
  profile?: ProfileMeta;
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#39': "'",
  '#x27': "'",
  nbsp: ' ',
};

/** Single-pass decode: output is never re-scanned for another entity. */
export function decodeEntities(value: string): string {
  return value.replace(/&(amp|lt|gt|quot|#0*39|#x27|nbsp);/gi, (entity, name: string) => {
    const key = name.toLowerCase().replace(/^#0+/, '#');
    return ENTITIES[key] ?? entity;
  });
}

function normalizeSpace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/**
 * Mirrors Jekyll's 160-character limit, but cuts on a word boundary so social
 * cards and search snippets never end mid-word.
 */
export function truncateDescription(value: string, max = 160): string {
  const text = normalizeSpace(value);
  if (text.length <= max) return text;
  const hard = text.slice(0, max - 3);
  const lastSpace = hard.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(max * 0.55) ? hard.slice(0, lastSpace) : hard;
  return cut.replace(/[\s,;:.!?\-–—]+$/u, '') + '...';
}

function imageTypeOf(image: string): string {
  const clean = image.split('?')[0].split('#')[0].toLowerCase();
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.gif')) return 'image/gif';
  if (clean.endsWith('.svg')) return 'image/svg+xml';
  return 'image/png';
}

function localImageDimensions(image: string): { width: number; height: number } | undefined {
  if (!image.startsWith('/')) return undefined;
  const clean = image.split('?')[0].split('#')[0];
  const file = path.join(process.cwd(), 'public', clean);
  if (!fs.existsSync(file)) return undefined;
  const dimensions = readImageDimensions(file);
  return dimensions ? { width: dimensions.width, height: dimensions.height } : undefined;
}

function displayTitleOf(meta: PageMeta): string {
  return decodeEntities(normalizeSpace(meta.seoTitle || meta.title || SITE.title));
}

function titleWithBrand(displayTitle: string): string {
  const brand = SITE.title;
  if (!displayTitle || displayTitle === brand) return brand;
  // The source copy sometimes already ends in "— Wombat", "· Wombat" or just " Wombat".
  const escaped = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`(?:^|[\\s—–\\-·|])${escaped}$`, 'i').test(displayTitle)) return displayTitle;
  return `${displayTitle} · ${brand}`;
}

/** Shared SEO/meta builder for legacy, component and content routes. */
export function buildSeo(input: SeoInput): SeoResult {
  const {
    lang,
    path,
    meta,
    alternates,
    fallbackDescription,
    ogType = 'website',
    article,
    profile,
  } = input;

  const canonical = SITE.url + path;
  const displayTitle = displayTitleOf(meta);
  const title = decodeEntities(titleWithBrand(displayTitle));

  const rawDescription = decodeEntities(
    normalizeSpace(
      meta.seoDescription || meta.description || fallbackDescription || SITE.description
    )
  );
  const description = truncateDescription(rawDescription);

  let image = meta.image || SITE.logo;
  // Social networks do not render SVG cards; fall back to the raster brand card.
  if (/\.svg($|\?)/i.test(image)) image = SITE.logo;
  const absoluteImage = image.includes('://') ? image : SITE.url + image;
  const imageType = imageTypeOf(image);
  const dimensions = localImageDimensions(image);
  const imageAlt =
    decodeEntities(
      normalizeSpace(
        article?.imageAlt ||
          profile?.imageAlt ||
          (profile ? `${profile.firstName} ${profile.lastName} — ${profile.jobTitle ?? ''}` : displayTitle)
      )
    ) || SITE.title;

  const alternateList = LOCALES.flatMap((target) => {
    const url = alternates[target];
    return url ? [{ lang: target, href: SITE.url + url }] : [];
  });
  const xDefault = alternates.en ? SITE.url + alternates.en : canonical;
  const ogLocaleAlternates = LOCALES.filter(
    (target) => target !== lang && Boolean(alternates[target])
  ).map((target) => OG_LOCALES[target]);

  const ratio = dimensions ? dimensions.width / dimensions.height : 1.91;
  const twitterCard: SeoResult['twitterCard'] = ratio >= 1.2 ? 'summary_large_image' : 'summary';

  return {
    displayTitle,
    title,
    description,
    canonical,
    image: absoluteImage,
    imageType,
    ...(dimensions ? { imageWidth: dimensions.width, imageHeight: dimensions.height } : {}),
    imageAlt,
    alternates: alternateList,
    xDefault,
    ogLocale: OG_LOCALES[lang],
    ogLocaleAlternates,
    ogType,
    noindex: meta.noindex,
    robots: meta.noindex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    twitterCard,
    article,
    profile,
  };
}
