import { describe, expect, it } from 'vitest';
import { en } from '../../src/i18n/en';
import { isActivePath, labelFor, resolveHref } from '../../src/lib/nav';

describe('resolveHref', () => {
  it('passes external, mail and anchor links through', () => {
    expect(resolveHref('https://example.com/', 'pl')).toBe('https://example.com/');
    expect(resolveHref('mailto:page@wombat-gov.dev', 'pl')).toBe(
      'mailto:page@wombat-gov.dev'
    );
    expect(resolveHref('#main', 'pl')).toBe('#main');
  });

  it('localizes known routes', () => {
    expect(resolveHref('/about/', 'pl')).toBe('/pl/about/');
    expect(resolveHref('/about/', 'de')).toBe('/de/about/');
    expect(resolveHref('/about/', 'en')).toBe('/about/');
  });

  it('keeps the EN/DE special cases', () => {
    expect(resolveHref('/blog/', 'de')).toBe('/de/blog/');
    expect(resolveHref('/blog/', 'fr')).toBe('/blog/');
    expect(resolveHref('/newsletter/', 'de')).toBe('/de/newsletter/');
    expect(resolveHref('/swiss-market/', 'de')).toBe('/de/swiss-market/');
  });

  it('leaves docs and unlocalized links alone', () => {
    expect(resolveHref('/docs/', 'pl')).toBe('/docs/');
    expect(resolveHref('/about/', 'pl', false)).toBe('/about/');
  });

  it('leaves unknown paths unchanged', () => {
    expect(resolveHref('/not-a-route/', 'pl')).toBe('/not-a-route/');
  });

  it('returns an anchor for missing links', () => {
    expect(resolveHref(undefined, 'en')).toBe('#');
  });
});

describe('labelFor', () => {
  it('uses the dictionary value', () => {
    expect(labelFor(en, 'blog', 'Fallback')).toBe('Blog');
  });

  it('falls back when the key is missing', () => {
    expect(labelFor(en, 'not_a_key', 'Fallback')).toBe('Fallback');
    expect(labelFor(en, undefined, 'Fallback')).toBe('Fallback');
  });
});

describe('isActivePath', () => {
  it('matches the localized home only for home', () => {
    expect(isActivePath('/pl/', '/pl/', 'pl')).toBe(true);
    expect(isActivePath('/pl/', '/pl/about/', 'pl')).toBe(false);
  });

  it('matches exact and nested paths', () => {
    expect(isActivePath('/pl/about/', '/pl/about/', 'pl')).toBe(true);
    expect(isActivePath('/pl/about/', '/pl/about/team/', 'pl')).toBe(true);
    expect(isActivePath('/pl/about/', '/pl/legal/', 'pl')).toBe(false);
  });

  it('ignores trailing slashes', () => {
    expect(isActivePath('/about', '/about/', 'en')).toBe(true);
  });
});
