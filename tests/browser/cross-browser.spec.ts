import { expect, test } from '@playwright/test';
import process from 'node:process';
import { CORE_ROUTES, openPage } from './helpers';

// The bundled Firefox build fails to start on macOS 26 ("Could not find
// profile folder"); Linux CI still executes these tests.
test.skip(
  ({ browserName }) => browserName === 'firefox' && process.platform === 'darwin',
  'Playwright Firefox is not runnable on macOS in this environment'
);

test('core routes render in every browser', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  for (const route of CORE_ROUTES) {
    const response = await openPage(page, route);
    expect(response?.status(), `${route} status`).toBe(200);
    await expect(page.locator('header.site-header'), `${route} header`).toHaveCount(1);
    await expect(page.locator('footer.site-footer'), `${route} footer`).toHaveCount(1);
    await expect(page.locator('main#main'), `${route} main`).toHaveCount(1);
    await expect(page.locator('.lang-option'), `${route} languages`).toHaveCount(8);
  }

  expect(errors, errors.join('; ')).toEqual([]);
});

test('theme toggle works', async ({ page }) => {
  await openPage(page, '/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.click('#theme-toggle');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#theme-toggle svg')).toHaveCount(1);
  await page.click('#theme-toggle');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('language preference survives an English fallback', async ({ page }) => {
  await openPage(page, '/cloud/aws/');
  await page.click('.lang-switch__trigger');
  await page.click('[data-lang-option="pl"]');
  await page.waitForLoadState('domcontentloaded');

  await expect(page).toHaveURL(/\/cloud\/aws\/$/);
  expect(await page.evaluate(() => localStorage.getItem('wombat-lang'))).toBe('pl');

  await page.goto('/about/');
  await page.waitForURL('**/pl/about/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
});
