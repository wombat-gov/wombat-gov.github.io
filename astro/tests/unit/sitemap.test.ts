import { describe, expect, it } from 'vitest';
import { GET } from '../../src/pages/sitemap.xml';

async function sitemapUrls(): Promise<string[]> {
  const response = await GET({} as never);
  const xml = await response.text();
  return [...xml.matchAll(/<loc>https:\/\/wombat-gov\.dev([^<]+)<\/loc>/g)].map(
    (match) => match[1]
  );
}

describe('sitemap', () => {
  it('contains every indexable marketing page', async () => {
    const urls = await sitemapUrls();
    expect(urls).toHaveLength(448);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain('/');
    expect(urls).toContain('/de/');
    expect(urls).toContain('/wombat/');
    expect(urls).toContain('/pl/about/');
  });

  it('excludes redirect aliases and noindex pages', async () => {
    const urls = await sitemapUrls();
    expect(urls).not.toContain('/pillars/');
    expect(urls).not.toContain('/translations/');
    expect(urls).not.toContain('/de/translations/');
    expect(urls).not.toContain('/fr/pillars/');
  });

  it('uses absolute production URLs only', async () => {
    const urls = await sitemapUrls();
    expect(urls.every((url) => url.startsWith('/'))).toBe(true);
  });
});
