import type { PageDictionary } from './en';

const dePages = {
  common: {
    backTo: 'Zurück zu',
    readMore: 'Weiterlesen',
    download: 'Herunterladen',
    externalLink: 'Öffnet in einem neuen Tab',
    lastUpdated: 'Zuletzt aktualisiert',
    allProviders: 'Alle Anbieter',
    provider: 'Anbieter',
    region: 'Region',
    controls: 'Controls',
    quickstart: 'Schnellstart',
    copy: 'Kopieren',
    copied: 'Kopiert',
  },
  cloud: {},
  compliance: {},
  personas: {},
  contributors: {},
  trust: {},
  swissMarket: {},
  sovereignty: {},
  brand: {},
  newsletter: {},
  staff: {},
  blog: {},
};

// Compile-time check: missing keys or wrong value types fail here.
const _check: PageDictionary = dePages;
void _check;

export { dePages };
