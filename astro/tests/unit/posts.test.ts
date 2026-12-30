import { describe, expect, it } from 'vitest';
import {
  authorFor,
  categorySlug,
  postByUrl,
  postsForLang,
  staffBySlug,
} from '../../src/data/posts';

describe('posts', () => {
  it('resolves a post by its URL', () => {
    const post = postByUrl('/cloud/2025/11/25/waf-a-new-approach/');
    expect(post?.lang).toBe('en');
    expect(post?.slug).toBe('waf-a-new-approach');
    expect(post?.title).toContain('New Approach');
  });

  it('returns undefined for an unknown URL', () => {
    expect(postByUrl('/not-a-post/')).toBeUndefined();
  });

  it('groups posts by language', () => {
    const en = postsForLang('en');
    const de = postsForLang('de');
    expect(en.length).toBe(5);
    expect(de.length).toBe(5);
    expect(en.every((post) => post.lang === 'en')).toBe(true);
    expect(de.every((post) => post.lang === 'de')).toBe(true);
  });

  it('resolves the author to a staff member', () => {
    const post = postByUrl('/cloud/2025/11/25/waf-a-new-approach/');
    expect(authorFor(post!)).toMatchObject({ slug: 'sascha', name: 'Sascha Lewandowski' });
  });

  it('maps underscores in category names to URL slugs', () => {
    expect(categorySlug('best_practices')).toBe('best-practices');
    expect(categorySlug('open_source')).toBe('open-source');
    expect(categorySlug('cloud')).toBe('cloud');
  });

  it('keeps a staff lookup by slug', () => {
    expect(staffBySlug.get('artem')?.name).toBe('Artem Lajko');
  });
});
