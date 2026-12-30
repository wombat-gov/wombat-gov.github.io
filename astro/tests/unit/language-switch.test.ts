import { describe, expect, it } from 'vitest';
import { buildLanguageOptions } from '../../src/lib/language-switch';

describe('buildLanguageOptions', () => {
  it('always exposes all eight locales', () => {
    const items = buildLanguageOptions({ en: '/', de: '/de/' });
    expect(items).toHaveLength(8);
    expect(items.map((item) => item.lang)).toEqual([
      'en', 'de', 'fr', 'nl', 'es', 'it', 'pl', 'pt',
    ]);
  });

  it('uses exact translations when present', () => {
    const items = buildLanguageOptions({
      en: '/about/',
      de: '/de/about/',
      pl: '/pl/about/',
    });
    expect(items.find((item) => item.lang === 'pl')).toMatchObject({
      href: '/pl/about/',
      fallback: false,
    });
  });

  it('falls back to English for untranslated pages', () => {
    const items = buildLanguageOptions({ en: '/cloud/aws/', de: '/de/cloud/aws/' });
    const polish = items.find((item) => item.lang === 'pl');
    expect(polish).toMatchObject({
      href: '/cloud/aws/',
      fallback: true,
    });
  });

  it('falls back to the language home when no English page exists', () => {
    const items = buildLanguageOptions({ de: '/de/only-german/' });
    const polish = items.find((item) => item.lang === 'pl');
    const english = items.find((item) => item.lang === 'en');
    expect(polish).toMatchObject({ href: '/pl/', fallback: true });
    expect(english).toMatchObject({ href: '/', fallback: true });
  });

  it('includes localized labels and flags', () => {
    const items = buildLanguageOptions({ en: '/' });
    expect(items.find((item) => item.lang === 'de')).toMatchObject({
      name: 'Deutsch',
      flag: '🇩🇪',
    });
  });
});
