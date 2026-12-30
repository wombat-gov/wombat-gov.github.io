#!/usr/bin/env node
/**
 * Accessibility gate for the built marketing site.
 *
 *   npm --prefix astro run build
 *   python3 -m http.server 4010 -d astro/dist &
 *   BASE_URL=http://127.0.0.1:4010 npm run test:a11y
 *
 * Checks WCAG 2.1 A/AA rules with axe-core on representative page families,
 * in light and dark mode, desktop and mobile. Exit code 1 on any violation.
 */
import { existsSync } from 'node:fs';
import process from 'node:process';
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:4010';
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath =
  process.env.PLAYWRIGHT_EXECUTABLE_PATH ||
  (existsSync(MAC_CHROME) ? MAC_CHROME : undefined);

const ROUTES = [
  '/',
  '/de/',
  '/about/',
  '/de/about/',
  '/pillars/security/',
  '/cloud/aws/',
  '/de/cloud/aws/',
  '/compliance/nis2/',
  '/de/compliance/nis2/',
  '/blog/',
  '/governance/open_source/cloud/2026/10/29/wombat-the-new-voice-of-wafpp/',
  '/staff_members/artem/',
  '/de/staff_members/artem/',
  '/wombat/',
  '/wombatpass/scorecard/',
  '/404.html',
];

const THEMED_ROUTES = new Set(['/', '/de/', '/cloud/aws/', '/staff_members/artem/']);
const MOBILE_ROUTES = new Set(['/', '/de/', '/cloud/aws/', '/blog/']);

const results = [];

function record(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
  if (!ok) console.log(`FAIL ${name} ${detail}`);
}

async function seed(context) {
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
}

async function prepare(page, theme) {
  await page.addStyleTag({
    content:
      '[class*="rise"]{opacity:1 !important;transform:none !important;transition:none !important;}',
  });
  await page.evaluate((value) => {
    if (value === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
  }, theme);
  await page.waitForTimeout(150);
}

async function scan(page, route, theme, viewport) {
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const detail = axe.violations
    .map((violation) => {
      const targets = violation.nodes
        .flatMap((node) => node.target)
        .slice(0, 3)
        .join(', ');
      return `${violation.id} (${violation.impact}): ${targets}`;
    })
    .join(' | ');
  if (axe.violations.length && process.env.A11Y_DEBUG) {
    const state = await page.evaluate(() => ({
      theme: document.documentElement.getAttribute('data-theme'),
      prefersDark: matchMedia('(prefers-color-scheme: dark)').matches,
      lead: getComputedStyle(document.querySelector('.wf6-hero__lead') || document.body).color,
      background: getComputedStyle(document.body).backgroundColor,
    }));
    console.log('DEBUG', JSON.stringify(state));
  }
  record(
    `axe ${route} ${theme} ${viewport}`,
    axe.violations.length === 0,
    detail
  );
}

async function runDesktop(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await seed(context);
  for (const route of ROUTES) {
    for (const theme of THEMED_ROUTES.has(route) ? ['light', 'dark'] : ['light']) {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(BASE_URL + route, { waitUntil: 'domcontentloaded' });
      await prepare(page, theme);
      await scan(page, route, theme, 'desktop');
      record(
        `page errors ${route} ${theme}`,
        errors.length === 0,
        errors.join('; ')
      );
      await page.close();
    }
  }
  await context.close();
}

async function runMobile(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await seed(context);
  for (const route of MOBILE_ROUTES) {
    const page = await context.newPage();
    await page.goto(BASE_URL + route, { waitUntil: 'domcontentloaded' });
    await prepare(page, 'light');
    await scan(page, route, 'light', 'mobile');
    await page.close();
  }
  await context.close();
}

async function main() {
  const browser = await chromium.launch(
    executablePath ? { executablePath, headless: true } : { headless: true }
  );
  try {
    await runDesktop(browser);
    await runMobile(browser);
  } finally {
    await browser.close();
  }

  const failed = results.filter((result) => !result.ok);
  console.log(`${results.length - failed.length}/${results.length} accessibility checks passed.`);
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
