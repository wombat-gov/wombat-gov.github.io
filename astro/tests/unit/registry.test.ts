import { describe, expect, it } from 'vitest';
import { LOCALES, routes } from '../../src/i18n/routes';
import {
  canonicalLocale,
  enabledEntries,
  entryById,
  localesFor,
  pathToEntry,
} from '../../src/routes/registry';

describe('legacy route table', () => {
  it('has all eight locales for every core route', () => {
    for (const [ref, localized] of Object.entries(routes)) {
      for (const lang of LOCALES) {
        expect(localized[lang], `${ref} missing ${lang}`).toBeTruthy();
      }
    }
  });
});

describe('route registry', () => {
  it('resolves localized URLs to the same entry', () => {
    expect(pathToEntry.get('/about/')?.id).toBe('about');
    expect(pathToEntry.get('/pl/about/')?.id).toBe('about');
    expect(pathToEntry.get('/de/about/')?.id).toBe('about');
  });

  it('keeps partial component routes at EN/DE', () => {
    const entry = pathToEntry.get('/cloud/aws/');
    expect(entry?.id).toBe('cloud_aws');
    expect(localesFor(entry!)).toEqual(['en', 'de']);
  });

  it('keeps German posts at root-level URLs', () => {
    const entry = entryById.get('post:60-days');
    expect(entry?.locales.en).toBe(
      '/cloud/open_source/governance/2026/03/14/60-days-to-frankfurt/'
    );
    expect(entry?.locales.de).toBe(
      '/cloud/open_source/governance/2026/03/14/60-tage-bis-frankfurt/'
    );
  });

  it('marks the translation report as noindex', () => {
    const entry = entryById.get('translations');
    expect(entry?.meta.en?.noindex).toBe(true);
    expect(entry?.meta.de?.noindex).toBe(true);
  });

  it('keeps redirect aliases separate from real pages', () => {
    const entry = entryById.get('redirect:/pillars/');
    expect(entry?.kind).toBe('redirect');
    expect(entry?.meta.en?.redirectTo).toBe('/saeulen/');
  });

  it('chooses English as the canonical locale when available', () => {
    expect(canonicalLocale(entryById.get('cloud_aws')!)).toBe('en');
    expect(canonicalLocale(entryById.get('post:60-days')!)).toBe('en');
  });

  it('includes the app pages in the enabled registry', () => {
    const ids = new Set(enabledEntries.map((entry) => entry.id));
    expect(ids.has('wombat')).toBe(true);
    expect(ids.has('wombatpass_scorecard')).toBe(true);
  });
});
