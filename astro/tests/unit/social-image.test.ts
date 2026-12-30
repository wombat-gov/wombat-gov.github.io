import { describe, expect, it } from 'vitest';
import { resolveSocialImage } from '../../src/lib/social-image';

describe('resolveSocialImage', () => {
  it('uses the English provider card for English', () => {
    expect(resolveSocialImage('cloud_aws', 'en', '/fallback.png')).toBe(
      '/images/og/cloud/aws.png'
    );
  });

  it('uses the localized provider card for German', () => {
    expect(resolveSocialImage('cloud_aws', 'de', '/fallback.png')).toBe(
      '/images/og/cloud/aws-de.png'
    );
  });

  it('falls back for an unknown provider asset', () => {
    expect(resolveSocialImage('cloud_not-real', 'en', '/fallback.png')).toBe(
      '/fallback.png'
    );
  });

  it('maps brand and app cards', () => {
    expect(resolveSocialImage('brand', 'de', '/fallback.png')).toBe(
      '/images/og/brand-de.png'
    );
    expect(resolveSocialImage('wombat', 'en', '/fallback.png')).toBe(
      '/images/og/wombat-room.png'
    );
    expect(resolveSocialImage('wombatpass_scorecard', 'de', '/fallback.png')).toBe(
      '/images/og/wombatpass-scorecard-de.png'
    );
  });

  it('uses local staff portraits', () => {
    expect(resolveSocialImage('staff:sascha', 'en', '/fallback.png')).toBe(
      '/images/staff/sascha.jpg'
    );
  });

  it('leaves unrelated ids on the supplied fallback', () => {
    expect(resolveSocialImage('not-a-page', 'en', '/fallback.png')).toBe('/fallback.png');
    expect(resolveSocialImage(undefined, 'en', '/fallback.png')).toBe('/fallback.png');
  });
});
