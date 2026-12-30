import { expect, test } from '@playwright/test';
import { openPage } from './helpers';

test('language menu opens and closes with the keyboard', async ({ page }) => {
  await openPage(page, '/');
  const trigger = page.locator('.lang-switch__trigger');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.lang-switch__menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('cloud provider pages keep their data furniture', async ({ page }) => {
  await openPage(page, '/cloud/');
  await expect(page.locator('.hub-card')).toHaveCount(25);

  await openPage(page, '/cloud/coverage/');
  await expect(page.locator('.hub-table tbody tr:not(.hub-table__group)')).toHaveCount(25);
  await expect(page.locator('.hub-table a[href^="mailto:"]')).toHaveCount(25);

  await openPage(page, '/cloud/aws/');
  await expect(page.locator('.hub-map img')).toHaveCount(1);
  await expect(page.locator('h2', { hasText: 'quickstart' })).toHaveCount(1);
  await expect(page.locator('h2', { hasText: 'Control coverage by pillar' })).toHaveCount(1);
  await expect(page.locator('.hub-data-disclaimer')).toHaveCount(1);

  await openPage(page, '/de/cloud/aws/');
  await expect(page.locator('.hub-map img')).toHaveCount(1);
  await expect(page.locator('.hub-data-disclaimer')).toContainText('Daten und Prüfung');

  await openPage(page, '/de/cloud/');
  await expect(page.locator('.hub-card')).toHaveCount(25);
});

test('staff profile keeps its sections and scrollspy', async ({ page }) => {
  await openPage(page, '/staff_members/artem/');
  await expect(page.locator('.profile-header')).toHaveCount(1);
  await expect(page.locator('.profile-sidebar')).toHaveCount(1);
  await expect(page.locator('.profile-main')).toHaveCount(1);
  expect(await page.locator('.profile-anchor').count()).toBeGreaterThanOrEqual(2);
  await expect(page.locator('.profile-stat__value')).not.toHaveCount(0);
  await expect(page.locator('.profile-next')).toHaveCount(1);
  await expect(page.locator('.profile-team__link')).toHaveCount(3);

  await page.evaluate(() => {
    const el = document.getElementById('conferences');
    if (!el) throw new Error('Missing #conferences section');
    document.documentElement.style.scrollBehavior = 'auto';
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, Math.max(0, top - window.innerHeight * 0.3));
  });
  await page.waitForTimeout(600);
  await expect(page.locator('.profile-anchor.is-active')).toHaveAttribute('href', '#conferences');

  await openPage(page, '/staff_members/sascha/');
  await expect(page.locator('.profile-article')).not.toHaveCount(0);
});

test('German footer and security contact remain intact', async ({ page }) => {
  await openPage(page, '/de/');
  const footer = await page.locator('footer').innerHTML();
  expect(footer).toContain('/de/cloud/');
  expect(footer).toContain('/de/compliance/');
  expect(footer).toContain('/de/trust/');
  expect(footer).toContain('/docs/');

  const response = await page.goto('/.well-known/security.txt');
  expect(response?.status()).toBe(200);
  const securityText = await page.textContent('body');
  expect(securityText).toContain('Contact: mailto:page@wombat-gov.dev');
  expect(securityText).toContain('Policy: https://wombat-gov.dev/trust/');
});

test('hub pages do not overflow horizontally on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of [
    '/cloud/',
    '/cloud/aws/',
    '/cloud/coverage/',
    '/de/cloud/',
    '/de/compliance/',
    '/de/trust/',
    '/cloud/map/',
    '/staff_members/artem/',
  ]) {
    await openPage(page, route);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow, `${route} horizontal overflow`).toBeLessThanOrEqual(1);
  }
});
