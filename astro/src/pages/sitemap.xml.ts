import type { APIRoute } from 'astro';
import { enabledEntries, registryEntries } from '../routes/registry';
import { SITE } from '../i18n/ui';

const EXCLUDED_URLS = new Set<string>();
for (const entry of registryEntries) {
  for (const [lang, url] of Object.entries(entry.locales)) {
    if (!url) continue;
    const meta = entry.meta[lang as keyof typeof entry.meta];
    if (entry.kind === 'redirect' || meta?.noindex || meta?.layout === 'redirect') {
      EXCLUDED_URLS.add(url);
    }
  }
}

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
  // Derive the sitemap from the route registry so new indexable pages cannot
  // be forgotten. Redirect aliases and noindex pages stay out.
  const indexable = new Set<string>();
  for (const entry of enabledEntries) {
    for (const url of Object.values(entry.locales)) {
      if (url && !EXCLUDED_URLS.has(url)) indexable.add(url);
    }
  }
  const urls = [...indexable].sort().map(
    (url) => `  <url><loc>${escapeXml(SITE.url + url)}</loc><changefreq>monthly</changefreq><priority>${priority(url)}</priority></url>`
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
