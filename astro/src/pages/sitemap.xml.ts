import type { APIRoute } from 'astro';
import sitemapUrls from '../data/sitemap-urls.json';
import { SITE } from '../i18n/ui';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function priority(url: string): string {
  if (url === '/') return '1.0';
  if (url.startsWith('/saeulen/') || url.startsWith('/pillars/')) return '0.9';
  if (url.startsWith('/governance-community/') || url.startsWith('/roadmap/')) return '0.8';
  return '0.7';
}

export const GET: APIRoute = () => {
  // The translation coverage report is an internal QA page (noindex).
  const indexable = (sitemapUrls as string[]).filter(
    (url) => !/^\/(?:[a-z]{2}\/)?translations\/$/.test(url)
  );
  const urls = indexable.map(
    (url) => `  <url><loc>${escapeXml(SITE.url + url)}</loc><changefreq>monthly</changefreq><priority>${priority(url)}</priority></url>`
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
