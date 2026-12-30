import { describe, expect, it } from 'vitest';
import {
  buildSeo,
  decodeEntities,
  truncateDescription,
} from '../../src/lib/page-meta';
import type { PageMeta } from '../../src/routes/registry';

const meta = (overrides: Partial<PageMeta> = {}): PageMeta => ({
  title: 'Security Pillar',
  description:
    'Protect workloads against threats, misconfigurations and unauthorized access across every layer.',
  image: '/images/og/pillars/security.png',
  noindex: false,
  redirectTo: '',
  layout: 'default',
  ...overrides,
});

describe('decodeEntities', () => {
  it('decodes supported entities', () => {
    expect(decodeEntities('&amp; &lt; &gt; &quot; &#039; &#x27; &nbsp;')).toBe(
      "& < > \" ' '  "
    );
  });

  it('decodes only once', () => {
    expect(decodeEntities('&amp;lt;script&amp;gt;')).toBe('&lt;script&gt;');
  });

  it('leaves unknown entities untouched', () => {
    expect(decodeEntities('&copy; &unknown;')).toBe('&copy; &unknown;');
  });
});

describe('truncateDescription', () => {
  it('leaves short text unchanged', () => {
    expect(truncateDescription('Short description.')).toBe('Short description.');
  });

  it('cuts long text at a word boundary', () => {
    const value = `${'architecture '.repeat(20)}end`;
    const result = truncateDescription(value);
    expect(result.length).toBeLessThanOrEqual(160);
    expect(result.endsWith('...')).toBe(true);
    expect(result).not.toMatch(/\s\.\.\.$/);
    expect(result.slice(0, -3).endsWith('architecture')).toBe(true);
  });

  it('collapses whitespace before measuring', () => {
    expect(truncateDescription('a   b\n c')).toBe('a b c');
  });
});

describe('buildSeo', () => {
  it('builds canonical, hreflang and Open Graph fields', () => {
    const seo = buildSeo({
      lang: 'en',
      path: '/pillars/security/',
      meta: meta(),
      alternates: {
        en: '/pillars/security/',
        de: '/de/pillars/security/',
      },
      fallbackDescription: 'fallback',
    });

    expect(seo.title).toBe('Security Pillar · Wombat');
    expect(seo.canonical).toBe('https://wombat-gov.dev/pillars/security/');
    expect(seo.alternates).toEqual([
      { lang: 'en', href: 'https://wombat-gov.dev/pillars/security/' },
      { lang: 'de', href: 'https://wombat-gov.dev/de/pillars/security/' },
    ]);
    expect(seo.xDefault).toBe('https://wombat-gov.dev/pillars/security/');
    expect(seo.ogLocale).toBe('en_GB');
    expect(seo.ogLocaleAlternates).toEqual(['de_DE']);
    expect(seo.image).toBe('https://wombat-gov.dev/images/og/pillars/security.png');
    expect(seo.imageType).toBe('image/png');
    expect(seo.imageWidth).toBe(1200);
    expect(seo.imageHeight).toBe(630);
    expect(seo.twitterCard).toBe('summary_large_image');
    expect(seo.robots).toContain('max-image-preview:large');
  });

  it('does not duplicate an existing brand suffix', () => {
    const seo = buildSeo({
      lang: 'en',
      path: '/changelog/',
      meta: meta({ title: 'Changelog — Wombat' }),
      alternates: { en: '/changelog/' },
    });
    expect(seo.title).toBe('Changelog — Wombat');
  });

  it('uses seoTitle for long pages', () => {
    const seo = buildSeo({
      lang: 'en',
      path: '/post/',
      meta: meta({ title: 'A very long visible title', seoTitle: 'Short title' }),
      alternates: { en: '/post/' },
    });
    expect(seo.title).toBe('Short title · Wombat');
    expect(seo.displayTitle).toBe('Short title');
  });

  it('uses the short Twitter card for square profile images', () => {
    const seo = buildSeo({
      lang: 'en',
      path: '/staff_members/artem/',
      meta: meta({ image: '/images/staff/artem.jpg' }),
      alternates: { en: '/staff_members/artem/' },
      ogType: 'profile',
      profile: {
        firstName: 'Artem',
        lastName: 'Lajko',
        username: 'la-cc',
        jobTitle: 'Head Platform Engineering',
      },
    });
    expect(seo.imageWidth).toBe(400);
    expect(seo.imageHeight).toBe(400);
    expect(seo.twitterCard).toBe('summary');
    expect(seo.ogType).toBe('profile');
    expect(seo.imageAlt).toBe('Artem Lajko — Head Platform Engineering');
  });

  it('marks noindex pages and passes article metadata through', () => {
    const seo = buildSeo({
      lang: 'en',
      path: '/post/',
      meta: meta({ noindex: true }),
      alternates: { en: '/post/' },
      ogType: 'article',
      article: {
        publishedTime: '2026-10-29',
        modifiedTime: '2026-10-30',
        authorName: 'Sascha Lewandowski',
        authorUrl: 'https://wombat-gov.dev/staff_members/sascha/',
        section: 'Governance',
        tags: ['Governance', 'Open Source'],
        imageAlt: 'Post cover',
      },
    });
    expect(seo.robots).toBe('noindex, nofollow');
    expect(seo.article?.authorName).toBe('Sascha Lewandowski');
    expect(seo.article?.tags).toEqual(['Governance', 'Open Source']);
    expect(seo.imageAlt).toBe('Post cover');
  });
});
