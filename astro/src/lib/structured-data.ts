import { SITE } from '../i18n/ui';
import type { SeoResult } from './page-meta';

export type PageSchemaType =
  | 'website'
  | 'article'
  | 'profile'
  | 'collection'
  | 'about'
  | 'app';

export interface StructuredDataInput {
  lang: string;
  path: string;
  seo: SeoResult;
  pageType: PageSchemaType;
  siteDescription: string;
  navigation: {
    home: string;
    blog: string;
    about: string;
  };
}

const ORGANIZATION_ID = `${SITE.url}/#organization`;
const WEBSITE_ID = `${SITE.url}/#website`;
const ORGANIZATION_LOGO = `${SITE.url}/images/wombat-mark.png`;

function imageObject(seo: SeoResult): Record<string, unknown> {
  return {
    '@type': 'ImageObject',
    url: seo.image,
    ...(seo.imageWidth ? { width: seo.imageWidth } : {}),
    ...(seo.imageHeight ? { height: seo.imageHeight } : {}),
  };
}

function breadcrumbTrail(input: StructuredDataInput): Array<{ name: string; item: string }> {
  const { lang, path, seo, pageType, navigation } = input;
  const home = lang === 'en' ? '/' : `/${lang}/`;
  if (path === home) return [];

  const trail = [{ name: navigation.home, item: SITE.url + home }];

  if (pageType === 'article') {
    trail.push({ name: navigation.blog, item: SITE.url + (lang === 'en' ? '/blog/' : `/${lang}/blog/`) });
  } else if (pageType === 'profile') {
    trail.push({ name: navigation.about, item: SITE.url + (lang === 'en' ? '/about/' : `/${lang}/about/`) });
  }

  trail.push({ name: seo.displayTitle, item: seo.canonical });
  return trail;
}

/** Builds one JSON-LD graph: Organization, WebSite, page entity and breadcrumbs. */
export function buildStructuredData(input: StructuredDataInput): Record<string, unknown> {
  const { lang, seo, pageType, siteDescription } = input;
  const webpageId = `${seo.canonical}#webpage`;

  const organization = {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: SITE.title,
    url: `${SITE.url}/`,
    description: siteDescription,
    logo: {
      '@type': 'ImageObject',
      url: ORGANIZATION_LOGO,
      width: 512,
      height: 512,
    },
    sameAs: ['https://github.com/wombat-gov', 'https://github.com/waf2p/'],
  };

  const website = {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: `${SITE.url}/`,
    name: SITE.title,
    description: siteDescription,
    inLanguage: lang,
    publisher: { '@id': ORGANIZATION_ID },
  };

  const graph: Record<string, unknown>[] = [organization, website];

  if (pageType === 'app') {
    graph.push({
      '@type': 'WebApplication',
      '@id': `${seo.canonical}#webapp`,
      name: seo.displayTitle,
      description: seo.description,
      url: seo.canonical,
      image: imageObject(seo),
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any',
      inLanguage: lang,
      isPartOf: { '@id': WEBSITE_ID },
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    });
  } else {
    const pageSchema =
      pageType === 'profile'
        ? 'ProfilePage'
        : pageType === 'collection'
          ? 'CollectionPage'
          : pageType === 'about'
            ? 'AboutPage'
            : 'WebPage';

    const webpage: Record<string, unknown> = {
      '@type': pageSchema,
      '@id': webpageId,
      url: seo.canonical,
      name: seo.title,
      description: seo.description,
      inLanguage: lang,
      isPartOf: { '@id': WEBSITE_ID },
      primaryImageOfPage: imageObject(seo),
    };

    if (pageType === 'profile' && seo.profile) {
      const personId = `${seo.canonical}#person`;
      webpage.mainEntity = { '@id': personId };
      graph.push(webpage);
      graph.push({
        '@type': 'Person',
        '@id': personId,
        name: `${seo.profile.firstName} ${seo.profile.lastName}`.trim(),
        ...(seo.profile.jobTitle ? { jobTitle: seo.profile.jobTitle } : {}),
        url: seo.canonical,
        image: imageObject(seo),
        ...(seo.profile.sameAs?.length ? { sameAs: seo.profile.sameAs } : {}),
        worksFor: { '@id': ORGANIZATION_ID },
      });
    } else if (pageType === 'article' && seo.article) {
      const articleId = `${seo.canonical}#article`;
      webpage.mainEntity = { '@id': articleId };
      webpage.datePublished = seo.article.publishedTime;
      webpage.dateModified = seo.article.modifiedTime ?? seo.article.publishedTime;
      graph.push(webpage);
      graph.push({
        '@type': 'Article',
        '@id': articleId,
        headline: seo.displayTitle,
        description: seo.description,
        url: seo.canonical,
        image: imageObject(seo),
        datePublished: seo.article.publishedTime,
        dateModified: seo.article.modifiedTime ?? seo.article.publishedTime,
        inLanguage: lang,
        ...(seo.article.authorName
          ? {
              author: {
                '@type': 'Person',
                name: seo.article.authorName,
                ...(seo.article.authorUrl ? { url: seo.article.authorUrl } : {}),
              },
            }
          : {}),
        publisher: { '@id': ORGANIZATION_ID },
        mainEntityOfPage: { '@id': webpageId },
        ...(seo.article.section ? { articleSection: seo.article.section } : {}),
        ...(seo.article.tags?.length ? { keywords: seo.article.tags.join(', ') } : {}),
        isAccessibleForFree: true,
      });
    } else {
      graph.push(webpage);
    }
  }

  const trail = breadcrumbTrail(input);
  if (trail.length > 1) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${seo.canonical}#breadcrumb`,
      itemListElement: trail.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: crumb.item,
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
