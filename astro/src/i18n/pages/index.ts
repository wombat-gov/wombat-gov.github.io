import { enPages, type PageDictionary } from './en';
import { dePages } from './de';

export type PageLocale = 'en' | 'de';

export const pageDictionaries: Record<PageLocale, PageDictionary> = {
  en: enPages,
  de: dePages,
};

export function usePageTranslations(lang: PageLocale): PageDictionary {
  return pageDictionaries[lang] ?? pageDictionaries.en;
}

export type { PageDictionary };
