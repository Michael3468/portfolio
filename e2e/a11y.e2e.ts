import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Result } from 'axe-core';
import fs from 'node:fs';

import { PAGES } from '../src/shared/constants/seo';

/**
 * Автоматическая проверка доступности собранного сайта через axe-core.
 *
 * Сканируются все публичные страницы: главная, проекты, контакты и две
 * страницы проектов (обычный проект и тестовое задание). Проверяются только
 * правила WCAG 2.0–2.2 уровней A/AA: best-practice правила (`region`,
 * `heading-order`, `page-has-heading-one`) намеренно исключены — иначе скан
 * начнёт диктовать структуру страниц, а не находить реальные дефекты.
 *
 * Дополнительно проверяются доступные имена карточек проектов и декоративность
 * их превью: это защита от регрессии, при которой `alt` картинки дублирует
 * заголовок и скринридер читает название проекта дважды.
 *
 * Все тесты этого файла помечены тегом `@a11y`: `npm run test:a11y` запускает
 * только их, а `npm run test:e2e` — всё остальное (`--grep-invert @a11y`),
 * поэтому в хуках axe-скан не выполняется дважды.
 */

/** Правила axe, соответствующие WCAG 2.0–2.2 уровней A и AA. */
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];

interface ProjectData {
  readonly id: number;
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

interface ScanTarget {
  readonly name: string;
  readonly path: string;
}

/** Страницы, которые сканирует axe. */
const SCAN_TARGETS: readonly ScanTarget[] = [
  { name: 'home', path: PAGES.home.path },
  { name: 'projects', path: PAGES.projects.path },
  { name: 'contacts', path: PAGES.contacts.path },
  { name: 'project page', path: `/project/${sampleProject.id}` },
  { name: 'test task page', path: `/project/${sampleTestTask.id}` },
];

/**
 * Превращает нарушения axe в читаемое сообщение для вывода в отчёте теста.
 *
 * @param violations - Список нарушений из результата `analyze()`.
 * @returns Многострочная строка с правилом, влиянием и селекторами узлов.
 */
const formatViolations = (violations: readonly Result[]): string =>
  violations
    .map(({ id, impact, help, nodes }) => {
      const targets = nodes
        .map((node) => `    ${node.target.join(' ')} — ${node.failureSummary ?? 'нет описания'}`)
        .join('\n');

      return `[${impact ?? 'n/a'}] ${id}: ${help}\n${targets}`;
    })
    .join('\n\n');

test.beforeEach(async ({ page }) => {
  // Анимации и автопрокрутка слайдера выключаются: скан не зависит от кадров
  // анимации, а заодно проверяется сама поддержка `prefers-reduced-motion`.
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

for (const target of SCAN_TARGETS) {
  test(`has no WCAG A/AA violations: ${target.name} @a11y`, async ({ page }) => {
    await page.goto(target.path);
    await expect(page.locator('body')).toBeVisible();

    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

    expect(results.violations, formatViolations(results.violations)).toEqual([]);
  });
}

test('header typing subtitle exposes one stable accessible text @a11y', async ({ page }) => {
  await page.goto(PAGES.home.path);

  const headerWrapper = page.locator('.header__wrapper');
  await expect(headerWrapper).toBeVisible();

  // Анимированная визуальная часть скрыта от дерева доступности, поэтому
  // в снимке остаётся только стабильная копия текста.
  await expect(page.locator('.animation-typing__text')).toHaveAttribute('aria-hidden', 'true');
  const snapshot = await headerWrapper.ariaSnapshot();
  expect(snapshot.match(/Full-Stack Developer/g)).toHaveLength(1);
});

test('project cards expose a single accessible name and a decorative preview @a11y', async ({
  page,
}) => {
  await page.goto(PAGES.projects.path);

  // Страница подгружается лениво (React.lazy), поэтому ждём первую карточку.
  await expect(page.locator('.project').first()).toBeVisible();

  const visibleCards = page.locator('.project:not([aria-hidden="true"])');
  const count = await visibleCards.count();
  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count; index += 1) {
    const card = visibleCards.nth(index);
    const title = (await card.locator('.project__title').innerText()).trim();

    // Точное имя: при дублировании `alt` + заголовок имя стало бы «Title Title».
    await expect(card.locator('a[href^="/project/"]')).toHaveAccessibleName(title);
    await expect(card.locator('img')).toHaveAttribute('alt', '');
  }
});
