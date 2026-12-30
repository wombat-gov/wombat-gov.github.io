import type { Page } from '@playwright/test';

export type Theme = 'light' | 'dark';

/**
 * Opens a page with deterministic consent, theme and motion state. Seasonal
 * and consent overlays are hidden, reveal transitions are forced to their end
 * state, and fonts are awaited before assertions or screenshots.
 */
export async function openPage(
  page: Page,
  route: string,
  theme: Theme = 'light'
): Promise<Awaited<ReturnType<Page['goto']>>> {
  await page.addInitScript(
    ({ theme }) => {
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
        localStorage.setItem('theme', theme);
      } catch {
        /* ignore */
      }
    },
    { theme }
  );

  const response = await page.goto(route, { waitUntil: 'networkidle' });
  await page.addStyleTag({
    content: `
      [data-adv-intro], [data-cookie-consent] { display: none !important; }
      [class*="rise"] { opacity: 1 !important; transform: none !important; transition: none !important; }
      *, *::before, *::after { animation: none !important; transition: none !important; }
    `,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  return response;
}

export const CORE_ROUTES = ['/', '/de/', '/cloud/aws/', '/blog/', '/pl/about/'] as const;
