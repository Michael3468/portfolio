import { expect, test, type Page } from '@playwright/test';

import { projects } from './helpers/projects';

/**
 * E2E-проверка безопасности внешних ссылок на страницах проектов.
 *
 * Каждая страница проекта содержит ссылки GitHub и Live Demo, а навбар —
 * ссылку на профиль GitHub. Все они ведут на сторонние сайты, поэтому должны
 * использовать только протокол `https:` и открываться с `rel="noopener noreferrer"`:
 * иначе новая вкладка получила бы доступ к `window.opener` (reverse tabnabbing).
 */

/** Внешняя ссылка страницы: адрес, протокол и значение атрибута `rel`. */
interface ExternalLink {
  readonly href: string;
  readonly protocol: string;
  readonly rel: string;
}

/**
 * Собирает все внешние (`http:`/`https:`) ссылки страницы.
 *
 * Внутренние адреса (`/projects`, `/project/15`) и не-HTTP-схемы (`mailto:`)
 * игнорируются: проверяются только абсолютные ссылки на сторонние сайты.
 *
 * @param page - Страница Playwright.
 * @returns Список внешних ссылок с их адресом, протоколом и значением `rel`.
 */
const collectExternalLinks = (page: Page): Promise<readonly ExternalLink[]> =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('a[href]'))
      .map((anchor) => ({
        href: anchor.getAttribute('href') ?? '',
        rel: anchor.getAttribute('rel') ?? '',
      }))
      .filter(({ href }) => /^https?:\/\//i.test(href))
      .map(({ href, rel }) => ({ href, protocol: new URL(href).protocol, rel })),
  );

test('project pages expose only https external links with rel="noopener noreferrer"', async ({
  page,
}) => {
  const violations: string[] = [];

  for (const project of projects) {
    const path = `/project/${project.id}`;
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: project.title })).toBeVisible();

    const links = await collectExternalLinks(page);
    expect(links.length, `${path}: expected at least one external link`).toBeGreaterThan(0);

    for (const link of links) {
      if (link.protocol !== 'https:') {
        violations.push(`${path}: insecure protocol ${link.protocol} in ${link.href}`);
      }

      const relTokens = link.rel.toLowerCase().split(/\s+/);
      if (!relTokens.includes('noopener') || !relTokens.includes('noreferrer')) {
        violations.push(
          `${path}: missing rel="noopener noreferrer" in ${link.href} (rel="${link.rel}")`,
        );
      }
    }
  }

  expect(violations).toEqual([]);
});
