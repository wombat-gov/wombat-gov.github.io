import fs from 'node:fs';
import path from 'node:path';

/**
 * Picks the most relevant 1200×630 social card for a route. The Jekyll site
 * shipped dedicated cards for pillars, cloud providers, apps and brand pages;
 * those were not wired into the Astro registry, so every page fell back to the
 * generic logo. Pages without a dedicated card keep their own imagery.
 */

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const existsCache = new Map<string, boolean>();

function localExists(url: string): boolean {
  if (!url.startsWith('/')) return true;
  const clean = url.split('?')[0].split('#')[0];
  if (existsCache.has(clean)) return existsCache.get(clean) ?? false;
  const found = fs.existsSync(path.join(PUBLIC_DIR, clean));
  existsCache.set(clean, found);
  return found;
}

function deSuffix(lang: string): string {
  return lang === 'de' ? '-de' : '';
}

/** Explicit, hand-checked cards for pages that have artwork. */
function explicitImage(id: string, lang: string): string | undefined {
  const de = deSuffix(lang);

  if (id.startsWith('staff:')) {
    return `/images/staff/${id.slice('staff:'.length)}.jpg`;
  }

  if (id.startsWith('cloud_') && !['cloud', 'cloud_coverage', 'cloud_methodology', 'cloud_map'].includes(id)) {
    return `/images/og/cloud/${id.slice('cloud_'.length)}${de}.png`;
  }

  if (id === 'compliance' || id.startsWith('compliance_')) {
    return '/images/og/compliance-matrix.png';
  }

  const map: Record<string, string> = {
    brand: `/images/og/brand${de}.png`,
    wombat: `/images/og/wombat-room${de}.png`,
    wombatpass_scorecard: `/images/og/wombatpass-scorecard${de}.png`,
    'wombatpass-install': '/images/og/wombatpass-install.jpg',
    wombatpass_action: '/images/og/wombatpass-action.jpg',
    'governance-community': '/images/og/governance-community.jpg',
    sovereignty: `/images/og/pillars/sovereign${de}.png`,
    about: '/images/wombat-og.png',
    contributing: '/images/wombat-og.png',
    roles: '/images/wombat-og.png',
    conferences: '/images/wombat-og.png',
    press: '/images/wombat-og.png',
    // Product pages keep a UI screenshot, but the lighter dashboard rather than a 12 MB original.
    wombatpass: '/assets/images/wombatpass/Executive_Dashboard_bright.png',
    // 1200×630 crops for screenshots whose originals exceed social-platform limits.
    controls: '/images/og/controls.png',
    glossary: '/images/og/controls.png',
    use_cases: '/images/og/compliance-matrix.png',
    use_case_fintech: '/images/og/compliance-matrix.png',
    use_case_platform: '/images/og/controls-overview.png',
    use_case_academic: '/images/og/maturity-journey.png',
  };

  return map[id];
}

export function resolveSocialImage(id: string | undefined, lang: string, fallback: string): string {
  if (!id) return fallback;
  const candidate = explicitImage(id, lang);
  if (candidate && localExists(candidate)) return candidate;
  return fallback;
}
