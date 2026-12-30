#!/usr/bin/env node
/**
 * Playwright smoke test for the Astro build.
 *
 *   npm run build
 *   python3 -m http.server 4010 -d dist &
 *   BASE_URL=http://127.0.0.1:4010 node scripts/smoke.mjs
 */
import { existsSync } from 'node:fs';
import process from 'node:process';
import { chromium } from 'playwright';
import { LOCALES, routes as routeTable } from '../src/i18n/routes.ts';

const CORE_URLS = new Set(
  Object.values(routeTable).flatMap((paths) =>
    LOCALES.map((lang) => paths[lang]).filter(Boolean)
  )
);

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:4010';
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath =
  process.env.PLAYWRIGHT_EXECUTABLE_PATH ||
  (existsSync(MAC_CHROME) ? MAC_CHROME : undefined);

const routes = [
  ['/', 8], ['/de/', 8], ['/fr/', 8], ['/about/', 8], ['/de/about/', 8],
  ['/saeulen/', 8], ['/de/saeulen/', 8], ['/pillars/security/', 8],
  ['/de/pillars/security/', 8], ['/press/', 8], ['/de/press/', 8],
  ['/legal/', 8], ['/de/legal/', 8], ['/impressum/', 8], ['/de/impressum/', 8],
  ['/404.html', 8], ['/de/404.html', 8], ['/advent/', 8], ['/de/advent/', 8],
  ['/cloud/', 8], ['/de/cloud/aws/', 8], ['/cloud/coverage/', 8],
  ['/compliance/nis2/', 8], ['/de/compliance/', 8],
  ['/for/', 8], ['/de/for/', 8], ['/for/cisos/', 8], ['/de/for/finops/', 8],
  ['/contributors/', 8], ['/de/contributors/ranks/', 8],
  ['/trust/', 8], ['/de/trust/', 8], ['/swiss-market/', 8], ['/de/swiss-market/', 8],
  ['/sovereignty/', 8], ['/de/sovereignty/', 8], ['/newsletter/', 8], ['/de/newsletter/', 8],
  ['/brand/', 8], ['/de/brand/', 8],
  ['/blog/', 8], ['/de/blog/', 8], ['/blog/category/cloud/', 8], ['/de/blog/category/cloud/', 8],
  ['/category/cloud/', 8], ['/staff_members/sascha/', 8], ['/de/staff_members/sascha/', 8],
  ['/cloud/2025/11/25/waf-a-new-approach/', 8], ['/cloud/2025/11/25/waf-ein-neuer-ansatz/', 8],
  ['/wombat/', 8], ['/de/wombat/', 8], ['/wombatpass/scorecard/', 8], ['/de/wombatpass/scorecard/', 8],
];

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
}

const browser = await chromium.launch(executablePath ? { executablePath, headless: true } : { headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
// Pre-seed consent so the first-visit dialog does not cover the UI under test.
await context.addInitScript(() => {
  try {
    localStorage.setItem(
      'wafpp-cookie-consent',
      JSON.stringify({
        necessary: true,
        version: 1,
        updated: new Date().toISOString(),
        analytics: false,
        functional: true,
        marketing: false,
      })
    );
  } catch {
    /* ignore */
  }
});

for (const [route, expectedLocales] of routes) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const response = await page.goto(BASE_URL + route, { waitUntil: 'domcontentloaded' });
  check(`${route} status`, response && response.status() === 200, String(response?.status()));
  check(`${route} title`, (await page.title()).length > 0);
  check(`${route} header`, (await page.locator('header.site-header').count()) === 1);
  check(`${route} footer`, (await page.locator('footer.site-footer').count()) === 1);
  check(`${route} main`, (await page.locator('main#main').count()) === 1);
  check(`${route} lang options`, (await page.locator('.lang-option').count()) === expectedLocales);
  check(`${route} canonical`, (await page.locator('link[rel="canonical"]').count()) === 1);
  check(`${route} no page errors`, errors.length === 0, errors.join('; '));
  await page.close();
}

// Widgets on the English home page.
{
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(BASE_URL + '/', { waitUntil: 'domcontentloaded' });

  // First visit opens the consent dialog; dismiss it before touching the UI.
  if (await page.isVisible('#cookie-consent')) {
    await page.click('[data-cookie-accept]');
  }

  const before = await page.getAttribute('html', 'data-theme');
  await page.click('#theme-toggle');
  const after = await page.getAttribute('html', 'data-theme');
  check('theme toggle changes theme', before !== after, `${before} -> ${after}`);
  check('theme toggle renders an icon', (await page.locator('#theme-toggle svg').count()) === 1);
  await page.click('#theme-toggle');

  await page.click('#cookie-trigger');
  await page.waitForSelector('#cookie-consent.is-open');
  check('cookie dialog opens', await page.isVisible('#cookie-consent'));
  await page.click('[data-cookie-accept]');
  await page.waitForSelector('#cookie-consent', { state: 'hidden' });
  check('cookie dialog closes', !(await page.isVisible('#cookie-consent')));

  const navLinks = await page.locator('.site-header a[href^="/"]').evaluateAll(
    (links, allowed) =>
      [...new Set(links.map((link) => link.getAttribute('href')))]
        .filter((href) => allowed.includes(href))
        .slice(0, 12),
    [...CORE_URLS]
  );
  for (const href of navLinks) {
    const res = await context.request.get(BASE_URL + href);
    check(`nav link ${href}`, res.status() === 200, String(res.status()));
  }
  check('home no page errors', errors.length === 0, errors.join('; '));
  await page.close();
}

// Control room and scorecard are self-contained vanilla apps.
{
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(BASE_URL + '/wombat/', { waitUntil: 'networkidle' });
  const dig = page.locator('[data-wr-dig]').first();
  check('control room dig button', await dig.count() === 1);
  if (await dig.count()) {
    const before = await page.locator('[data-wr-count]').first().textContent().catch(() => '');
    await dig.click();
    const after = await page.locator('[data-wr-count]').first().textContent().catch(() => '');
    check('control room dig changes count', before !== after, `${before} -> ${after}`);
  }
  check('control room no page errors', errors.length === 0, errors.join('; '));
  await page.close();
}
{
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(BASE_URL + '/wombatpass/scorecard/', { waitUntil: 'networkidle' });
  check('scorecard has config', await page.locator('[data-wsc-config]').count() === 1);
  check('scorecard has card', await page.locator('[data-wsc-card]').count() >= 1);
  check('scorecard no page errors', errors.length === 0, errors.join('; '));
  await page.close();
}

// German about page must not mark Home as active.
{
  const page = await context.newPage();
  await page.goto(BASE_URL + '/de/about/', { waitUntil: 'domcontentloaded' });
  const activeHome = await page.locator('.nav-main > a.active').first().textContent().catch(() => '');
  check('de/about home not active', (activeHome || '').trim() !== 'Home', activeHome || '');
  await page.close();
}

// Mobile menu.
{
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE_URL + '/de/', { waitUntil: 'domcontentloaded' });
  check('burger visible on mobile', await page.isVisible('#nav-toggle'));
  await page.click('#nav-toggle');
  check('mobile nav opens', await page.locator('body').evaluate((body) => body.classList.contains('nav-open') || getComputedStyle(document.querySelector('.nav')).display !== 'none'));
  await page.close();
}

// Language preference survives an English fallback and applies to the next
// translated page (cloud/aws has no Polish translation; about does).
{
  const langContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await langContext.addInitScript(() => {
    try {
      localStorage.setItem(
        'wafpp-cookie-consent',
        JSON.stringify({
          necessary: true,
          version: 1,
          updated: new Date().toISOString(),
          analytics: false,
          functional: true,
          marketing: false,
        })
      );
    } catch {
      /* ignore */
    }
  });
  const page = await langContext.newPage();
  await page.goto(BASE_URL + '/cloud/aws/', { waitUntil: 'domcontentloaded' });
  await page.click('.lang-switch__trigger');
  await page.click('[data-lang-option="pl"]');
  await page.waitForLoadState('domcontentloaded');
  check('untranslated page stays English', new URL(page.url()).pathname === '/cloud/aws/');
  check('language preference stored', (await page.evaluate(() => localStorage.getItem('wombat-lang'))) === 'pl');

  await page.goto(BASE_URL + '/about/', { waitUntil: 'domcontentloaded' });
  await page.waitForURL('**/pl/about/');
  check('translated page follows preference', new URL(page.url()).pathname === '/pl/about/');
  check('translated page language is Polish', (await page.getAttribute('html', 'lang')) === 'pl');
  await langContext.close();
}

await browser.close();

const failed = results.filter((result) => !result.ok);
for (const result of results) {
  if (!result.ok) console.log(`FAIL ${result.name} ${result.detail}`);
}
console.log(`${results.length - failed.length}/${results.length} checks passed.`);
process.exitCode = failed.length ? 1 : 0;
