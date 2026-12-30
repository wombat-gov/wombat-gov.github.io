import { describe, expect, it } from 'vitest';
import { formatCardDate, formatDate, truncate } from '../../src/lib/dates';

describe('formatDate', () => {
  it('formats English dates', () => {
    expect(formatDate('2026-10-29', 'en')).toBe('29 Oct 2026');
  });

  it('formats German dates', () => {
    expect(formatDate('2026-10-29', 'de')).toBe('29.10.2026');
  });

  it('returns invalid input unchanged', () => {
    expect(formatDate('not-a-date', 'en')).toBe('not-a-date');
  });
});

describe('formatCardDate', () => {
  it('uses localized short months', () => {
    expect(formatCardDate('2026-03-14', 'en')).toBe('14 Mar 2026');
    expect(formatCardDate('2026-03-14', 'de')).toBe('14 Mär 2026');
  });

  it('falls back to English month names for other locales', () => {
    expect(formatCardDate('2026-12-01', 'pl')).toBe('1 Dec 2026');
  });

  it('returns invalid input unchanged', () => {
    expect(formatCardDate('nope', 'de')).toBe('nope');
  });
});

describe('truncate', () => {
  it('leaves short values unchanged', () => {
    expect(truncate('short', 10)).toBe('short');
  });

  it('truncates with an ellipsis', () => {
    expect(truncate('a long value', 9)).toBe('a long...');
  });
});
