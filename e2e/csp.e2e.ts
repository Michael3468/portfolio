import { expect, test, type Page } from '@playwright/test';

import { PAGES } from '../src/shared/constants/seo';
import { projects, sampleProject } from './helpers/projects';

/**
 * E2E-тесты Content-Security-Policy production-сборки.
 *
 * CSP отдаётся статическим сервером из `dist/_headers` (как на Netlify и
 * Cloudflare Pages), поэтому тесты проверяют реальные заголовки, а не
 * конфигурацию. Главная регрессия, которую они ловят: `style-src` без
 * `'unsafe-inline'` ломает вёрстку, если React/framer-motion или сторонняя
 * зависимость начнут вставлять `<style>` либо атрибут `style` в разметке.
 * Стили, выставленные через CSSOM (`element.style.setProperty`), CSP
 * не блокирует — именно так работают React и framer-motion.
 */

/** Нарушения CSP, собранные на странице. */
interface CspViolations {
  readonly securitypolicyviolation: readonly string[];
  readonly console: readonly string[];
}

declare global {
  interface Window {
    __cspViolations?: string[];
  }
}

/** Маршруты, на которых проверяется отсутствие нарушений CSP. */
const ROUTES: readonly string[] = [
  PAGES.home.path,
  PAGES.projects.path,
  PAGES.contacts.path,
  `/project/${sampleProject.id}`,
  `/project/${projects[projects.length - 1].id}`,
  '/unknown-route',
];

/**
 * Подписывается на события `securitypolicyviolation` до загрузки скриптов
 * страницы, чтобы поймать нарушения при первом рендере.
 *
 * @param page - Страница Playwright.
 * @returns {Promise<void>} Завершается после установки слушателя.
 */
async function collectViolations(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      window.__cspViolations?.push(
        `${event.effectiveDirective} ← ${event.blockedURI || 'inline'} (${event.sample || 'без образца'})`,
      );
    });
  });
}

/**
 * Открывает маршрут и собирает нарушения CSP из событий и консоли браузера.
 *
 * @param page - Страница Playwright.
 * @param route - Маршрут сайта.
 * @returns Нарушения CSP, найденные на странице.
 */
async function visit(page: Page, route: string): Promise<CspViolations> {
  const consoleViolations: string[] = [];

  const onConsole = (message: { text(): string }): void => {
    if (/Content Security Policy/i.test(message.text())) {
      consoleViolations.push(message.text());
    }
  };

  page.on('console', onConsole);
  await page.goto(route, { waitUntil: 'networkidle' });
  // Даём анимациям и отложенным эффектам шанс выставить стили.
  await page.waitForTimeout(500);
  page.off('console', onConsole);

  const eventViolations = await page.evaluate(() => window.__cspViolations ?? []);

  return { securitypolicyviolation: eventViolations, console: consoleViolations };
}

test('CSP forbids inline styles and does not contain unsafe-inline', async ({ request }) => {
  const response = await request.get('/');
  const csp = response.headers()['content-security-policy'];

  expect(csp).toBeDefined();
  expect(csp).toContain("style-src 'self'");
  expect(csp).not.toContain('unsafe-inline');
  expect(csp).toContain("script-src 'self' 'sha256-");
});

test('no CSP violations occur on any route', async ({ page }) => {
  await collectViolations(page);

  for (const route of ROUTES) {
    const violations = await visit(page, route);

    expect(violations.securitypolicyviolation, `нарушения CSP на ${route}`).toEqual([]);
    expect(violations.console, `сообщения CSP в консоли на ${route}`).toEqual([]);
  }
});

test('React and framer-motion inline styles apply under a strict style-src', async ({ page }) => {
  await page.goto(PAGES.home.path);

  // SkillBackground выставляет transform плиток через CSSOM — стиль должен
  // быть применён, а не отброшен CSP.
  const tile = page.locator('.skill-background__tile').first();
  await expect(tile).toBeVisible();

  const transform = await tile.evaluate((element) => element.style.transform);
  expect(transform).toContain('translate');

  const computed = await tile.evaluate((element) => getComputedStyle(element).transform);
  expect(computed).not.toBe('none');

  // Стили из `style={{…}}` (например, отступы в Contacts) тоже применяются.
  await page.goto(PAGES.contacts.path);
  const marginBottom = await page
    .locator('div[style*="margin-bottom"]')
    .first()
    .evaluate((element) => getComputedStyle(element).marginBottom);
  expect(marginBottom).not.toBe('0px');
});
