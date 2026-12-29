import { en, type Dictionary } from './en';
import { de } from './de';
import { fr } from './fr';
import { nl } from './nl';
import { es } from './es';
import { it } from './it';
import { pl } from './pl';
import { pt } from './pt';

import type { Locale } from './routes';

export const dictionaries: Record<Locale, Dictionary> = { en, de, fr, nl, es, it, pl, pt };
export type { Dictionary };
export function useTranslations(lang: Locale): Dictionary {
  return dictionaries[lang] ?? dictionaries.en;
}
