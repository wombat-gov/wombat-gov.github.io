import type { Locale } from './routes';

export const FLAGS: Record<Locale, string> = {
  en: '🇬🇧',
  de: '🇩🇪',
  fr: '🇫🇷',
  nl: '🇳🇱',
  es: '🇪🇸',
  it: '🇮🇹',
  pl: '🇵🇱',
  pt: '🇵🇹',
};

export const OG_LOCALES: Record<Locale, string> = {
  // The English copy uses British spelling and the UK flag in the switcher.
  en: 'en_GB',
  de: 'de_DE',
  fr: 'fr_FR',
  nl: 'nl_NL',
  es: 'es_ES',
  it: 'it_IT',
  pl: 'pl_PL',
  pt: 'pt_PT',
};

/** Accessible labels for the language switcher, one per UI language. */
export const SWITCHER_ARIA: Record<Locale, string> = {
  en: 'Language: {name}, show more languages',
  de: 'Sprache: {name}, weitere Sprachen anzeigen',
  fr: 'Langue : {name}, afficher plus de langues',
  nl: 'Taal: {name}, meer talen tonen',
  es: 'Idioma: {name}, mostrar más idiomas',
  it: 'Lingua: {name}, mostra più lingue',
  pl: 'Język: {name}, pokaż więcej języków',
  pt: 'Idioma: {name}, mostrar mais idiomas',
};

/** Refs that receive the `frontpage` body class (mirrors _layouts/default.html). */
export const FRONT_PAGE_REFS = new Set([
  'home',
  'saeulen',
  'controls',
  'comparison',
  'why-not',
  'rfc',
  'glossary',
  'wafpass',
  'wafpass-install',
  'wafpass_action',
  'wafpass_mcp',
  'wombatpass',
  'wombatpass-install',
  'wombatpass_action',
  'wombatpass_mcp',
  'conferences',
  'blog',
  'contributing',
  'about',
  'vision',
  'roadmap',
  'cto',
  'legal',
  'changelog',
  'faq',
  'press',
  'code_of_conduct',
  'governance-community',
  'roles',
  'use_cases',
  'stay_updated',
  'impressum',
  '404',
  'advent',
]);

export const ASSET_VERSION = Date.now().toString(36);

export const SITE = {
  url: 'https://www.wombat-gov.dev',
  title: 'Wombat',
  description:
    'Wombat ist ein community-getriebenes, cloud-agnostisches Open-Source-Framework für Architektur, Security, Governance und Reifegradmodelle.',
  logo: '/images/wombat-og.png',
} as const;

/** Body-class parity for legacy and future content routes. */
export function isFrontPageRef(ref?: string): boolean {
  if (!ref) return false;
  if (FRONT_PAGE_REFS.has(ref)) return true;
  return (
    ref === 'blog' ||
    ref === 'post' ||
    ref.startsWith('blog/category/') ||
    ref.startsWith('staff_members/')
  );
}
