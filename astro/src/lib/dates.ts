import type { Locale } from '../i18n/routes';

export function formatDate(value: string, lang: Locale): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  if (lang === 'de') {
    return `${String(date.getUTCDate()).padStart(2, '0')}.${String(date.getUTCMonth() + 1).padStart(2, '0')}.${date.getUTCFullYear()}`;
  }
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(date.getUTCDate()).padStart(2, '0')} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

const SHORT_MONTHS: Record<string, string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
};

/** Short localized date used by blog cards (e.g. 29 Okt 2026). */
export function formatCardDate(value: string, lang: Locale): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const months = SHORT_MONTHS[lang] ?? SHORT_MONTHS.en;
  return `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function truncate(value: string, length: number): string {
  return value.length > length ? value.slice(0, length - 3) + '...' : value;
}
