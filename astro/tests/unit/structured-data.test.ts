import { describe, expect, it } from 'vitest';
import { buildSeo, type SeoInput } from '../../src/lib/page-meta';
import { buildStructuredData, type PageSchemaType } from '../../src/lib/structured-data';
import type { PageMeta } from '../../src/routes/registry';

const meta: PageMeta = {
  title: 'Security Pillar',
  description: 'Protect workloads against threats and misconfiguration.',
  image: '/images/og/pillars/security.png',
  noindex: false,
  redirectTo: '',
  layout: 'default',
};

const navigation = { home: 'Home', blog: 'Blog', about: 'About' };

function graphFor(pageType: PageSchemaType, overrides: Partial<SeoInput> = {}) {
  const seo = buildSeo({
    ...overrides,
    lang: overrides.lang ?? 'en',
    path: overrides.path ?? '/pillars/security/',
    meta: overrides.meta ?? meta,
    alternates: overrides.alternates ?? {
      en: '/pillars/security/',
      de: '/de/pillars/security/',
    },
  });
  return buildStructuredData({
    lang: 'en',
    path: '/pillars/security/',
    seo,
    pageType,
    siteDescription: 'Wombat description',
    navigation,
  })['@graph'] as Array<Record<string, unknown>>;
}

describe('buildStructuredData', () => {
  it('always emits Organization and WebSite', () => {
    const graph = graphFor('website');
    const types = graph.map((node) => node['@type']);
    expect(types).toContain('Organization');
    expect(types).toContain('WebSite');
    expect(types).toContain('WebPage');
    expect(types).toContain('BreadcrumbList');
  });

  it('uses a localized site description and square organization logo', () => {
    const graph = graphFor('website');
    const organization = graph.find((node) => node['@type'] === 'Organization');
    expect(organization?.description).toBe('Wombat description');
    expect(organization?.logo).toMatchObject({
      url: 'https://wombat-gov.dev/images/wombat-mark.png',
      width: 512,
      height: 512,
    });
  });

  it('emits Article for article pages', () => {
    const graph = graphFor('article', {
      path: '/post/',
      meta: { ...meta, title: 'Post title' },
      alternates: { en: '/post/' },
      ogType: 'article',
      article: {
        publishedTime: '2026-10-29',
        modifiedTime: '2026-10-30',
        authorName: 'Sascha Lewandowski',
        authorUrl: 'https://wombat-gov.dev/staff_members/sascha/',
        section: 'Governance',
        tags: ['Governance', 'Open Source'],
      },
    });
    const article = graph.find((node) => node['@type'] === 'Article');
    expect(article).toMatchObject({
      headline: 'Post title',
      datePublished: '2026-10-29',
      dateModified: '2026-10-30',
      articleSection: 'Governance',
      keywords: 'Governance, Open Source',
      isAccessibleForFree: true,
    });
    expect(article?.author).toMatchObject({
      name: 'Sascha Lewandowski',
      url: 'https://wombat-gov.dev/staff_members/sascha/',
    });
  });

  it('emits ProfilePage and Person for staff pages', () => {
    const graph = graphFor('profile', {
      path: '/staff_members/artem/',
      meta: { ...meta, title: 'Artem Lajko', image: '/images/staff/artem.jpg' },
      alternates: { en: '/staff_members/artem/' },
      ogType: 'profile',
      profile: {
        firstName: 'Artem',
        lastName: 'Lajko',
        username: 'la-cc',
        jobTitle: 'Head Platform Engineering',
        sameAs: ['https://github.com/la-cc/'],
      },
    });
    expect(graph.map((node) => node['@type'])).toContain('ProfilePage');
    const person = graph.find((node) => node['@type'] === 'Person');
    expect(person).toMatchObject({
      name: 'Artem Lajko',
      jobTitle: 'Head Platform Engineering',
      sameAs: ['https://github.com/la-cc/'],
    });
  });

  it('emits WebApplication for app pages', () => {
    const graph = graphFor('app', {
      path: '/wombat/',
      meta: { ...meta, title: 'Wombat Control Room', image: '/images/og/wombat-room.png' },
      alternates: { en: '/wombat/' },
    });
    const app = graph.find((node) => node['@type'] === 'WebApplication');
    expect(app).toMatchObject({
      name: 'Wombat Control Room',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any',
    });
  });
});
