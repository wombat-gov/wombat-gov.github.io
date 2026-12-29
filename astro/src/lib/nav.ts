import { type Locale } from '../i18n/routes';
import type { Dictionary } from '../i18n';
import { pathToEntry } from '../routes/registry';

/**
 * Resolves a logical (English) link to the localized URL for `lang`.
 * Mirrors _includes/header.html and _includes/footer.html:
 * - external/mail/anchor links pass through
 * - blog/newsletter/swiss-market keep their EN/DE special cases
 * - `localized: false` links stay English (docs, and pages not yet ported)
 * - anything with a known route uses its localized URL
 */
export function resolveHref(link: string | undefined, lang: Locale, localized = true): string {
  if (!link) return '#';
  if (/^(https?:|mailto:|tel:|#)/.test(link)) return link;

  // Explicit EN/DE-only pages win over the `localized` flag, matching the
  // header's special cases. This is also why `/for/` must NOT be in this list:
  // its footer entry is `localized: false` and has no German page yet.
  if (link === '/blog/') return lang === 'de' ? '/de/blog/' : '/blog/';
  if (link === '/newsletter/') return lang === 'de' ? '/de/newsletter/' : '/newsletter/';
  if (link === '/swiss-market/') return lang === 'de' ? '/de/swiss-market/' : '/swiss-market/';

  if (!localized || link.startsWith('/docs')) return link;

  const entry = pathToEntry.get(link);
  if (entry) {
    return entry.locales[lang] ?? entry.locales.en ?? link;
  }

  return link;
}

export function labelFor(
  dict: Dictionary,
  key: string | undefined,
  fallback: string | undefined
): string {
  if (key) {
    const value = (dict.nav as Record<string, string>)[key];
    if (value) return value;
  }
  return fallback ?? key ?? '';
}

export function isActivePath(href: string, pathname: string, lang: Locale): boolean {
  const clean = (value: string) => value.replace(/\/+$/, '') || '/';
  const a = clean(href);
  const b = clean(pathname);
  const home = clean(lang === 'en' ? '/' : `/${lang}/`);
  if (a === home) return b === home;
  if (a === '/') return b === '/';
  return b === a || b.startsWith(a + '/');
}
