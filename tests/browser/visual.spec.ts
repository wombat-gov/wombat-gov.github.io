import { expect, test } from '@playwright/test';
import { openPage, type Theme } from './helpers';

interface VisualCase {
  name: string;
  route: string;
  theme: Theme;
  width: number;
  height: number;
}

const cases: VisualCase[] = [
  { name: 'home-light-desktop', route: '/', theme: 'light', width: 1280, height: 900 },
  { name: 'home-dark-desktop', route: '/', theme: 'dark', width: 1280, height: 900 },
  { name: 'home-light-mobile', route: '/', theme: 'light', width: 390, height: 844 },
  { name: 'home-dark-mobile', route: '/', theme: 'dark', width: 390, height: 844 },
  { name: 'de-home-light-desktop', route: '/de/', theme: 'light', width: 1280, height: 900 },
  { name: 'cloud-aws-light-desktop', route: '/cloud/aws/', theme: 'light', width: 1280, height: 900 },
  { name: 'cloud-aws-dark-desktop', route: '/cloud/aws/', theme: 'dark', width: 1280, height: 900 },
  { name: 'pillar-security-light-desktop', route: '/pillars/security/', theme: 'light', width: 1280, height: 900 },
  { name: 'blog-light-desktop', route: '/blog/', theme: 'light', width: 1280, height: 900 },
  { name: 'staff-light-desktop', route: '/staff_members/artem/', theme: 'light', width: 1280, height: 900 },
  { name: 'scorecard-light-desktop', route: '/wombatpass/scorecard/', theme: 'light', width: 1280, height: 900 },
];

for (const visualCase of cases) {
  test(visualCase.name, async ({ page }) => {
    await page.setViewportSize({ width: visualCase.width, height: visualCase.height });
    await openPage(page, visualCase.route, visualCase.theme);
    await expect(page).toHaveScreenshot(`${visualCase.name}.png`);
  });
}
