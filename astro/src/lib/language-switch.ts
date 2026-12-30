import { LOCALES, type Locale } from '../i18n/routes';
import { dictionaries } from '../i18n';
import { FLAGS } from '../i18n/ui';

export interface LanguageOption {
  lang: Locale;
  name: string;
  flag: string;
  href: string;
  /** True when the current page has no page in this language. */
  fallback: boolean;
}

export type LanguageSources = Partial<Record<Locale, string>>;

/**
 * Builds the language menu. Every locale is shown, matching the Jekyll site:
 * an exact translation when it exists, otherwise the English equivalent, and
 * finally that language's home page.
 */
export function buildLanguageOptions(sources: LanguageSources = {}): LanguageOption[] {
  const englishUrl = sources.en;
  const homeFor = (target: Locale) => (target === 'en' ? '/' : `/${target}/`);

  return LOCALES.map((target) => ({
    lang: target,
    name: dictionaries[target].lang_name,
    flag: FLAGS[target],
    href: sources[target] ?? englishUrl ?? homeFor(target),
    fallback: !sources[target],
  }));
}
