import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import { loadEnv } from 'vite';

import {
  NOT_FOUND_PAGE,
  OG_IMAGE,
  PAGES,
  PROJECT_NOT_FOUND_PAGE,
  SITE_NAME,
  TWITTER_CARD,
} from '../src/shared/constants/seo';
import { resolveSiteUrl } from '../src/shared/constants/siteUrl';

/**
 * Smoke-тесты роутинга и ключевых сценариев на собранном сайте.
 * Проверяют, что страницы открываются, переходы работают, а тема сохраняется.
 */

interface ProjectData {
  readonly id: number;
  readonly title: string;
  readonly skills: string;
  readonly section: 'project' | 'testTask';
}

const projects = JSON.parse(
  fs.readFileSync(new URL('../src/shared/data/projects.json', import.meta.url), 'utf8'),
) as readonly ProjectData[];

/**
 * Находит первый проект из указанной секции данных `projects.json`.
 *
 * @param section - Секция проекта (`project` или `testTask`).
 * @returns Проект из данных сайта.
 * @throws {Error} Если в данных нет проекта нужной секции.
 */
const getProjectBySection = (section: ProjectData['section']): ProjectData => {
  const project = projects.find((item) => item.section === section);
  if (!project) {
    throw new Error(`No project found in section ${section}`);
  }
  return project;
};

const sampleProject = getProjectBySection('project');
const sampleTestTask = getProjectBySection('testTask');
const unknownProjectId = Math.max(...projects.map((project) => project.id)) + 1;

// Сборка читает VITE_SITE_URL из окружения/.env в режиме production — тесты используют тот же адрес.
const SITE_URL = resolveSiteUrl(loadEnv('production', process.cwd(), 'VITE_').VITE_SITE_URL);

test.beforeEach(({ page }, testInfo) => {
  // Ошибки, которые не перехвачены React (uncaught), считаем падением теста
  page.on('pageerror', (error) => {
    testInfo.fail(true, `Uncaught error: ${error.message}`);
  });
});

test('home page renders with its own title', async ({ page }) => {
  await page.goto(PAGES.home.path);

  await expect(page).toHaveTitle(PAGES.home.title);
  await expect(page.getByRole('navigation')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Frontend' })).toBeVisible();
});

test('skill background follows the mouse only horizontally and much slower', async ({ page }) => {
  await page.goto('/');

  const layer = page.locator('.skill-background__layer');
  const tiles = page.locator('.skill-background__tile');

  expect(await tiles.count()).toBeGreaterThan(0);
  await expect(tiles.first()).toHaveAttribute('src', /\.svg$/);

  await page.mouse.move(300, 300);
  await page.mouse.move(600, 450, { steps: 10 });

  // Курсор прошёл 300px по X — слой проходит 15px. Смещение по Y игнорируется.
  await expect
    .poll(() => layer.evaluate((element) => element.style.transform))
    .toBe('translate3d(15px, 0px, 0px)');
});

test('skill icons keep falling while the mouse moves', async ({ page }) => {
  await page.goto('/');

  const tile = page.locator('.skill-background__tile').first();
  const getY = (element: Element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42;

  const startY = await tile.evaluate(getY);

  await expect.poll(() => tile.evaluate(getY), { timeout: 3000 }).toBeGreaterThan(startY);

  // Иконка продолжает падать, пока курсор двигается.
  const beforeMoveY = await tile.evaluate(getY);
  await page.mouse.move(300, 300);
  await page.mouse.move(500, 350, { steps: 10 });

  await expect.poll(() => tile.evaluate(getY), { timeout: 3000 }).toBeGreaterThan(beforeMoveY);
});

test('projects page lists projects and test tasks', async ({ page }) => {
  await page.goto(PAGES.projects.path);

  await expect(page).toHaveTitle(PAGES.projects.title);
  await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeAttached();
  // В DOM слайдера только окно карточек: ближайшие видимые и скрытые (aria-hidden).
  // Берём карточку из видимой части окна.
  await expect(
    page.locator(`li:not([aria-hidden="true"]) a[href="/project/${sampleProject.id}"]`),
  ).toBeVisible();
  await expect(
    page.locator(`li:not([aria-hidden="true"]) a[href="/project/${sampleTestTask.id}"]`),
  ).toBeVisible();
});

test('hidden slider copies are inert and cannot take focus', async ({ page }) => {
  await page.goto('/projects');

  // Скрытые карточки окна ленты помечены aria-hidden и не должны быть доступны с клавиатуры,
  // иначе их ссылки остаются в tab-порядке.
  const hiddenCopy = page.locator('li[aria-hidden="true"]').first();
  await expect(hiddenCopy).toHaveAttribute('inert');

  const hiddenLink = hiddenCopy.locator('a').first();
  await hiddenLink.evaluate((element) => element.focus());
  await expect(hiddenLink).not.toBeFocused();
});

test('keyboard focus on a slider card shows a visible focus ring', async ({ page }) => {
  await page.goto('/projects');

  const slider = page.locator('.projects-slider').first();
  const prevArrow = slider.getByRole('button', { name: 'Previous project' });
  const focusedCard = page.locator('.project:has(a:focus-visible)');

  // Ставим фокус на левую стрелку и переходим Tab'ом на первую видимую карточку.
  await prevArrow.focus();
  await page.keyboard.press('Tab');

  await expect(focusedCard).toHaveCount(1);

  // Рамка рисуется псевдоэлементом поверх карточки: собственный outline
  // ссылки обрезается из-за overflow: hidden у .project.
  const ring = await focusedCard.evaluate((element) => {
    const style = getComputedStyle(element, '::after');
    return {
      content: style.content,
      borderWidth: style.borderTopWidth,
      borderStyle: style.borderTopStyle,
    };
  });

  expect(ring.content).not.toBe('none');
  expect(ring.borderWidth).toBe('2px');
  expect(ring.borderStyle).toBe('solid');
});

test('tab walks only through visible slider cards, in visual order', async ({ page }) => {
  await page.goto('/projects');

  const slider = page.locator('.projects-slider').first();
  const prevArrow = slider.getByRole('button', { name: 'Previous project' });
  const nextArrow = slider.getByRole('button', { name: 'Next project' });

  await prevArrow.focus();

  const focusedCards: string[] = [];
  for (let index = 0; index < 3; index += 1) {
    await page.keyboard.press('Tab');

    const focused = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      return {
        href: element?.getAttribute('href') ?? '',
        isCard: Boolean(element?.closest('.project')),
        isVisible: Boolean(element?.closest('.project:not([aria-hidden="true"])')),
      };
    });

    expect(focused.isCard).toBe(true);
    expect(focused.isVisible).toBe(true);
    focusedCards.push(focused.href);
  }

  // Все три карточки разные, а следующий Tab уходит на правую стрелку.
  expect(new Set(focusedCards).size).toBe(3);
  await page.keyboard.press('Tab');
  await expect(nextArrow).toBeFocused();

  // В обратную сторону: правая стрелка → третья, вторая, первая карточка → левая стрелка.
  const reversedCards: string[] = [];
  for (let index = 0; index < 3; index += 1) {
    await page.keyboard.press('Shift+Tab');
    reversedCards.push(
      await page.evaluate(
        () => (document.activeElement as HTMLElement | null)?.getAttribute('href') ?? '',
      ),
    );
  }

  expect(reversedCards).toEqual([...focusedCards].reverse());
  await page.keyboard.press('Shift+Tab');
  await expect(prevArrow).toBeFocused();
});

test('autoplay pauses while a visible card is focused and resumes on an arrow', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/projects');

  const slider = page.locator('.projects-slider').first();
  const activeDot = slider.locator('.projects-slider__dot[aria-current="true"]');
  const nextArrow = slider.getByRole('button', { name: 'Next project' });

  await slider.getByRole('button', { name: 'Previous project' }).focus();
  await page.keyboard.press('Tab');

  const activeBefore = await activeDot.getAttribute('aria-label');

  // Пока фокус на карточке, автопрокрутка остановлена.
  await page.clock.runFor(6000);
  await expect(activeDot).toHaveAttribute('aria-label', activeBefore ?? '');

  // После ухода фокуса на стрелку отсчёт начинается заново.
  await nextArrow.focus();
  await page.clock.runFor(5000);

  await expect(activeDot).not.toHaveAttribute('aria-label', activeBefore ?? '');
});

test('autoplay respects prefers-reduced-motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/projects');

  const slider = page.locator('.projects-slider').first();
  const activeDot = slider.locator('.projects-slider__dot[aria-current="true"]');
  const activeBefore = await activeDot.getAttribute('aria-label');

  // Автопрокрутка не должна запускаться вовсе, и кнопка паузы не нужна.
  await page.clock.runFor(15000);
  await expect(activeDot).toHaveAttribute('aria-label', activeBefore ?? '');
  await expect(slider.getByRole('button', { name: /slideshow/i })).toHaveCount(0);
});

test('pause button stops autoplay until it is resumed', async ({ page }) => {
  await page.clock.install();
  await page.goto('/projects');

  const slider = page.locator('.projects-slider').first();
  const activeDot = slider.locator('.projects-slider__dot[aria-current="true"]');
  const pauseButton = slider.getByRole('button', { name: 'Pause slideshow' });

  const initial = await activeDot.getAttribute('aria-label');
  await page.clock.runFor(5500);
  const afterAutoplay = await activeDot.getAttribute('aria-label');
  expect(afterAutoplay).not.toBe(initial);

  await pauseButton.click();
  const paused = await activeDot.getAttribute('aria-label');
  await page.clock.runFor(15000);
  await expect(activeDot).toHaveAttribute('aria-label', paused ?? '');

  await slider.getByRole('button', { name: 'Play slideshow' }).click();
  await page.clock.runFor(5500);
  await expect(activeDot).not.toHaveAttribute('aria-label', paused ?? '');
});

test('projects slider is a named carousel region and announces manual navigation', async ({
  page,
}) => {
  await page.goto('/projects');

  const slider = page.getByRole('region', { name: 'PROJECTS' });
  await expect(slider).toHaveAttribute('aria-roledescription', 'carousel');

  const announcement = slider.getByRole('status');
  await expect(announcement).toHaveText('');

  await slider.getByRole('button', { name: 'Next project' }).click();

  // Текст объявления: «Slide 2 of N: <проект>. Skills: <стек>».
  await expect(announcement).toHaveText(/^Slide 2 of \d+: .+\. Skills: .+$/);
});

test('slider live region stays silent while autoplay rotates slides', async ({ page }) => {
  await page.clock.install();
  await page.goto('/projects');

  const slider = page.getByRole('region', { name: 'PROJECTS' });
  const announcement = slider.getByRole('status');
  const activeDot = slider.locator('.projects-slider__dot[aria-current="true"]');
  const activeBefore = await activeDot.getAttribute('aria-label');

  await page.clock.runFor(5500);

  // Слайд сменился автопрокруткой, но live-регион молчит.
  await expect(activeDot).not.toHaveAttribute('aria-label', activeBefore ?? '');
  await expect(announcement).toHaveText('');
});

test('focus stays put on initial load and moves to the new heading on SPA navigation', async ({
  page,
}) => {
  await page.goto(PAGES.home.path);

  const homeHeading = page.getByRole('heading', { level: 1 });
  await expect(homeHeading).toBeVisible();
  await expect(homeHeading).not.toBeFocused();

  await page.getByRole('link', { name: 'Projects' }).click();

  await expect(page).toHaveURL(PAGES.projects.path);
  const projectsHeading = page.getByRole('heading', { level: 1, name: 'Projects' });
  await expect(projectsHeading).toBeAttached();
  await expect(projectsHeading).toBeFocused();

  await page.goBack();

  await expect(page).toHaveURL(PAGES.home.path);
  await expect(homeHeading).toBeVisible();
  await expect(homeHeading).toBeFocused();
});

test('navigating from a project card opens the project page', async ({ page }) => {
  await page.goto('/projects');

  await page.locator(`li:not([aria-hidden="true"]) a[href="/project/${sampleProject.id}"]`).click();

  await expect(page).toHaveURL(`/project/${sampleProject.id}`);
  const projectHeading = page.getByRole('heading', { level: 1, name: sampleProject.title });
  await expect(projectHeading).toBeVisible();
  await expect(projectHeading).toBeFocused();
  await expect(page.getByRole('main').getByRole('link', { name: 'GitHub' })).toBeVisible();
});

test('contacts page is reachable from the navbar', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('link', { name: 'Contacts' }).click();

  await expect(page).toHaveURL(PAGES.contacts.path);
  await expect(page).toHaveTitle(PAGES.contacts.title);
});

test('contacts page is closed from indexing and shows open contacts', async ({ page }) => {
  await page.goto(PAGES.contacts.path);

  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expect(page.getByRole('link', { name: '@mikhail3468' })).toHaveAttribute('rel', 'nofollow');
  await expect(page.getByRole('link', { name: 'mikhail3468@yandex.ru' })).toHaveAttribute(
    'href',
    'mailto:mikhail3468@yandex.ru',
  );
});

test('unknown project id shows the not-found message', async ({ page }) => {
  await page.goto(`/project/${unknownProjectId}`);

  await expect(page.getByRole('heading', { level: 1, name: '404' })).toBeVisible();
  await expect(page.getByText('Project not found')).toBeVisible();
});

test('unknown route shows the 404 page', async ({ page }) => {
  await page.goto('/this-page-does-not-exist');

  await expect(page.getByRole('heading', { level: 1, name: '404' })).toBeVisible();
  // 404 не должна указывать canonical на главную — ни в статике, ни после гидратации.
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to home' }).click();
  await expect(page).toHaveURL('/');
});

test('direct visit to a deep link works without client-side navigation', async ({ page }) => {
  await page.goto(PAGES.projects.path);

  await expect(page).toHaveTitle(PAGES.projects.title);
  // В DOM слайдера только окно карточек: ближайшие видимые и скрытые (aria-hidden).
  // Берём карточку из видимой части окна.
  await expect(
    page.locator(`li:not([aria-hidden="true"]) a[href="/project/${sampleProject.id}"]`),
  ).toBeVisible();
});

test('project pages are prerendered as static HTML without JavaScript', async ({ request }) => {
  // Статический сервер в playwright.config.ts не делает SPA-fallback:
  // если ответ 200, значит файл dist/project/<id>/index.html действительно создан.
  const response = await request.get(`/project/${sampleProject.id}`);

  expect(response.status()).toBe(200);

  const html = await response.text();
  expect(html).toContain(`<title>${sampleProject.title} — ${SITE_NAME}</title>`);
  expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/project/${sampleProject.id}" />`);
  expect(html).toContain('<meta name="robots" content="index, follow" />');
  expect(html).toContain(`<meta property="og:image" content="${SITE_URL}${OG_IMAGE.path}" />`);
  expect(html).toContain(`<meta name="twitter:card" content="${TWITTER_CARD}" />`);
  expect(html).toContain('<script type="application/ld+json">');
  expect(html).toContain('"@type":"CreativeWork"');
  expect(html).toContain('"@type":"BreadcrumbList"');
  expect(html).toContain('id="root"');
});

test('home page exposes Person and WebSite JSON-LD in static HTML', async ({ request }) => {
  const response = await request.get('/');
  expect(response.status()).toBe(200);

  const html = await response.text();
  expect(html).toContain('<script type="application/ld+json">');
  expect(html).toContain('"@type":"Person"');
  expect(html).toContain('"@type":"WebSite"');
});

test('JSON-LD updates on SPA navigation and is removed on noindex pages', async ({ page }) => {
  await page.goto('/projects');

  await page.locator(`li:not([aria-hidden="true"]) a[href="/project/${sampleProject.id}"]`).click();
  await expect(page).toHaveURL(`/project/${sampleProject.id}`);

  const jsonLd = page.locator('script[type="application/ld+json"]');
  await expect(jsonLd).toHaveCount(1);
  await expect.poll(() => jsonLd.textContent()).toContain('"@type":"CreativeWork"');
  await expect.poll(() => jsonLd.textContent()).toContain('"@type":"BreadcrumbList"');

  await page.getByRole('link', { name: 'Contacts' }).click();
  await expect(page).toHaveURL(PAGES.contacts.path);
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
});

test('social preview image is served as PNG', async ({ request }) => {
  const response = await request.get(OG_IMAGE.path);

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toBe('image/png');
  expect((await response.body()).byteLength).toBeGreaterThan(0);
});

test('header background image is served as WebP', async ({ page, request }) => {
  await page.goto('/');

  const backgroundImage = await page
    .locator('.header')
    .evaluate((element) => getComputedStyle(element).backgroundImage);
  expect(backgroundImage).toContain('.webp');

  const assetUrl = /url\("?(.+?)"?\)/.exec(backgroundImage)?.[1];
  if (!assetUrl) {
    throw new Error(`Header background URL not found in ${backgroundImage}`);
  }

  const response = await request.get(assetUrl);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toBe('image/webp');
  expect((await response.body()).byteLength).toBeGreaterThan(0);
});

test('unknown routes return the static 404 page with status 404', async ({ request }) => {
  const response = await request.get('/this-page-does-not-exist');

  expect(response.status()).toBe(404);

  const html = await response.text();
  expect(html).toContain(`<title>${NOT_FOUND_PAGE.title}</title>`);
  expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
  expect(html).not.toContain('rel="canonical"');
});

test('dark theme is applied on load and survives a reload', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('darkMode', 'dark'));
  await page.goto('/');

  await expect(page.locator('html')).toHaveClass(/dark/);

  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('theme toggle switches to light and persists the choice', async ({ page }) => {
  // Выставляем тему только при первой загрузке, иначе reload сбросит выбор пользователя
  await page.addInitScript(() => {
    if (localStorage.getItem('darkMode') === null) localStorage.setItem('darkMode', 'dark');
  });
  await page.goto('/');

  await page.getByRole('button', { name: 'Toggle theme' }).click();

  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#c1c1c1');

  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
});

test('theme toggle is reachable by Tab and shows a focus ring', async ({ page }) => {
  await page.goto('/');

  const nav = page.getByRole('navigation');
  const toggle = page.getByRole('button', { name: 'Toggle theme' });

  // Tab идёт слева направо: после Portfolio — ссылки меню, затем кнопка темы.
  await page.locator('.logo__link').focus();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'Home' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'Projects' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'Contacts' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(toggle).toBeFocused();

  const ring = await toggle.evaluate((element) => {
    const styles = getComputedStyle(element);
    return { style: styles.outlineStyle, width: parseFloat(styles.outlineWidth) };
  });
  expect(ring.style).not.toBe('none');
  expect(ring.width).toBeGreaterThan(0);

  // Enter на кнопке переключает тему так же, как клик мышью.
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('html')).not.toHaveClass(/dark/);
});

test('invalid saved theme falls back to dark before the first paint', async ({ page }) => {
  // Inline-скрипт в index.html дублирует getInitialDarkMode(): неизвестное значение
  // в localStorage должно давать тёмную тему по умолчанию.
  await page.addInitScript(() => localStorage.setItem('darkMode', 'purple'));
  await page.goto('/');

  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#252526');
});

test('saved light theme removes the dark class before the first paint', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('darkMode', 'light'));

  // Запоминаем класс <html> в момент появления <body>: inline-скрипт из <head>
  // уже выполнен, а module-скрипт приложения (React) ещё нет — это и есть
  // состояние до первой отрисовки. Так тест ловит FOUC, даже если React позже
  // «исправит» класс в useEffect.
  await page.addInitScript(() => {
    const state = window as unknown as { __darkClassBeforeBody?: boolean };

    const record = () => {
      if (state.__darkClassBeforeBody !== undefined || !document.body) return;
      state.__darkClassBeforeBody = document.documentElement.classList.contains('dark');
      observer.disconnect();
    };

    const observer = new MutationObserver(record);
    observer.observe(document, { childList: true, subtree: true });
    record();
  });

  await page.goto('/');

  const darkClassBeforeBody = await page.evaluate(
    () => (window as unknown as { __darkClassBeforeBody?: boolean }).__darkClassBeforeBody,
  );

  expect(darkClassBeforeBody).toBe(false);
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#c1c1c1');
});

test('project page exposes its own title, canonical, description and Open Graph', async ({
  page,
}) => {
  await page.goto(`/project/${sampleProject.id}`);

  await expect(page).toHaveTitle(`${sampleProject.title} — ${SITE_NAME}`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    `${SITE_URL}/project/${sampleProject.id}`,
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    `Skills: ${sampleProject.skills}`,
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    `${sampleProject.title} — ${SITE_NAME}`,
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    'content',
    `${SITE_URL}/project/${sampleProject.id}`,
  );
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', SITE_NAME);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    `${SITE_URL}${OG_IMAGE.path}`,
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', TWITTER_CARD);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    'content',
    `${SITE_URL}${OG_IMAGE.path}`,
  );
});

test('unknown project id is closed from indexing with its own title', async ({ page }) => {
  await page.goto(`/project/${unknownProjectId}`);

  await expect(page).toHaveTitle(PROJECT_NOT_FOUND_PAGE.title);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
});

test('direct deep link to a project renders the page and loads the cover', async ({ page }) => {
  // Заходим сразу на /project/<id>, минуя /projects: маршрут должен открыться
  // без клиентской навигации, а обложка — получить класс загрузки.
  await page.goto(`/project/${sampleProject.id}`);

  await expect(page.getByRole('heading', { level: 1, name: sampleProject.title })).toBeVisible();
  // exact: true ловит регрессию с удвоением доступного имени (alt иконки + текст).
  await expect(
    page.getByRole('main').getByRole('link', { name: 'GitHub', exact: true }),
  ).toBeVisible();

  const cover = page.locator('.mouse-parallax-bg');
  // Обложка декоративна: название уже озвучено в <h1>, роль img не нужна.
  await expect(cover).toHaveAttribute('alt', '');
  await expect(cover).toHaveAttribute('aria-hidden', 'true');
  await expect(cover).not.toHaveAttribute('role', 'img');
  await expect(cover).not.toHaveAttribute('aria-label');
  // В собранном сайте обложка отдаётся через srcset с двумя ширинами.
  const coverSrcset = (await cover.getAttribute('srcset')) ?? '';
  expect(coverSrcset).toMatch(/800w/);
  expect(coverSrcset).toMatch(/1200w/);
  await expect(page.locator('.project-details__container')).toHaveClass(
    /project-details__container__loaded/,
  );
});
