import { describe, expect, it } from 'vitest';
import {
  cloudData,
  cloudRegions,
  pillarList,
  providerBreakdowns,
  providerQuickstarts,
} from '../../src/data/clouds';
import { complianceData } from '../../src/data/compliance';
import { personaData } from '../../src/data/personas';
import { contributorRanks, ranksData } from '../../src/data/ranks';
import { sovereigntyData } from '../../src/data/sovereignty';
import { swissMarketData } from '../../src/data/swiss-market';
import { trustData } from '../../src/data/trust';

describe('validated content data', () => {
  it('loads 25 cloud providers and all support tables', () => {
    expect(Object.keys(cloudData.clouds)).toHaveLength(25);
    expect(Object.keys(cloudRegions)).toHaveLength(25);
    expect(Object.keys(providerQuickstarts).length).toBeGreaterThan(0);
    expect(Object.keys(providerBreakdowns).length).toBeGreaterThan(0);
    expect(pillarList).toHaveLength(8);
  });

  it('loads English and German compliance data', () => {
    expect(Object.keys(complianceData.en.regulations)).toHaveLength(7);
    expect(Object.keys(complianceData.de.regulations)).toHaveLength(7);
    expect(complianceData.en.regulations.nis2.title).toBe('NIS2');
  });

  it('loads all personas in both languages', () => {
    expect(Object.keys(personaData.en)).toHaveLength(4);
    expect(Object.keys(personaData.de)).toHaveLength(4);
  });

  it('loads trust, sovereignty and Swiss-market content', () => {
    expect(trustData.en.sections.length).toBeGreaterThan(0);
    expect(trustData.de.sections.length).toBeGreaterThan(0);
    expect(sovereigntyData.en.principles.length).toBeGreaterThan(0);
    expect(swissMarketData.en.current_items.length).toBeGreaterThan(0);
    expect(swissMarketData.de.current_items.length).toBeGreaterThan(0);
  });

  it('loads rank definitions and contributor ranks', () => {
    expect(ranksData.tiers.length).toBeGreaterThan(0);
    expect(Object.keys(ranksData.signals).length).toBeGreaterThan(0);
    expect(contributorRanks.contributors.length).toBeGreaterThan(0);
  });
});
