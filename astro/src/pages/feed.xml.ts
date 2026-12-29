import type { APIRoute } from 'astro';
import postsData from '../data/posts.json';
import { SITE } from '../i18n/ui';

interface Post {
  title: string;
  description: string;
  date: string;
  categories: string[];
  lang: string;
  url: string;
  body: string;
  image: string | null;
  feedOrder: number;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = () => {
  const posts = (postsData as Post[]).slice().sort((a, b) => a.feedOrder - b.feedOrder);
  const updated = posts[0]?.date ?? new Date().toISOString().slice(0, 10);

  const entries = posts.map((post) => {
    const link = `${SITE.url}${post.url}`;
    const categories = post.categories
      .map((category) => `    <category term="${escapeXml(category.replace(/_/g, ' '))}"/>`)
      .join('\n');
    const media = post.image
      ? `    <media:thumbnail url="${escapeXml(post.image.includes('://') ? post.image : SITE.url + post.image)}"/>\n    <media:content url="${escapeXml(post.image.includes('://') ? post.image : SITE.url + post.image)}" medium="image"/>`
      : '';

    return `  <entry xml:lang="${post.lang}">
    <title type="html">${escapeXml(post.title.replace(/'/g, '’'))}</title>
    <link href="${escapeXml(link)}" rel="alternate" type="text/html"/>
    <published>${post.date}T00:00:00Z</published>
    <updated>${post.date}T00:00:00Z</updated>
    <id>${escapeXml(link)}</id>
    <content type="html">${escapeXml(post.body)}</content>
    <summary type="html">${escapeXml(post.description || '')}</summary>
    <author><name>Wombat Community</name><email>info@wafpp.dev</email></author>
${categories}
${media}
  </entry>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <title type="html">Wombat</title>
  <subtitle>${escapeXml(SITE.description)}</subtitle>
  <link href="${SITE.url}/feed.xml" rel="self" type="application/atom+xml"/>
  <link href="${SITE.url}/" rel="alternate" type="text/html"/>
  <updated>${updated}T00:00:00Z</updated>
  <id>${SITE.url}/feed.xml</id>
  <author><name>Wombat Community</name><email>info@wafpp.dev</email></author>
  <generator uri="https://astro.build/">Astro</generator>
${entries}
</feed>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
