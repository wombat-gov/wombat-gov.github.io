#!/usr/bin/env node
/**
 * Converts the Jekyll data sources used by the componentized pages into JSON
 * modules under astro/src/data/. This is data preparation, not markup copying.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASTRO = path.resolve(__dirname, '..');
const ROOT = path.resolve(ASTRO, '..');
const DATA = path.join(ROOT, '_data');
const OUT = path.join(ASTRO, 'src', 'data');

const FILES = [
  ['clouds.yml', 'clouds.json'],
  ['cloud_regions.yml', 'cloud-regions.json'],
  ['provider_quickstarts.yml', 'provider-quickstarts.json'],
  ['provider_control_breakdown.yml', 'provider-control-breakdown.json'],
  ['compliance.yml', 'compliance.json'],
  ['compliance_de.yml', 'compliance-de.json'],
  ['personas.yml', 'personas.json'],
  ['trust.yml', 'trust.json'],
  ['trust_de.yml', 'trust-de.json'],
  ['swiss_market.yml', 'swiss-market.json'],
  ['swiss_market_de.yml', 'swiss-market-de.json'],
  ['sovereignty.yml', 'sovereignty.json'],
  ['sovereignty_de.yml', 'sovereignty-de.json'],
  ['ranks.yml', 'ranks.json'],
  ['contributor_ranks.json', 'contributor-ranks.json'],
  ['github_contributors.json', 'github-contributors.json'],
  ['newsletter.yml', 'newsletter.json'],
];

fs.mkdirSync(OUT, { recursive: true });
for (const [source, target] of FILES) {
  const file = path.join(DATA, source);
  if (!fs.existsSync(file)) {
    console.warn(`skip missing ${source}`);
    continue;
  }
  const value = yaml.load(fs.readFileSync(file, 'utf8'));
  fs.writeFileSync(path.join(OUT, target), JSON.stringify(value, null, 2));
  console.log(`${source} -> src/data/${target}`);
}
