import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

import {
  buildUrl,
  INDEXABLE_PAGES,
  type PageMeta,
  SITE_NAME,
  SITE_URL,
  STATIC_PAGES,
} from '../src/shared/constants/seo.js';

/** Маркер в index.html, на место которого плагин вставляет мета-теги страницы. */
export const SEO_HEAD_MARKER = '<!--seo-head-->';

/** Путь к данным проектов относительно корня проекта. */
export const PROJECTS_DATA_PATH = 'src/shared/data/projects.json';

/** Поля проекта, которые нужны для генерации статической страницы. */
export interface ProjectMetaSource {
  readonly id: number;
  readonly title: string;
  readonly skills: string;
}

/**
 * Метаданные статической страницы 404.
 *
 * Такой HTML отдаётся хостингом с кодом 404; приложение внутри него
 * показывает клиентскую страницу `NotFound`.
 */
export const NOT_FOUND_PAGE: PageMeta = {
  path: '/404.html',
  title: '404 — Portfolio',
  description: 'The page you are looking for does not exist.',
  noindex: true,
  canonical: false,
};

/**
 * Экранирует специальные символы для вставки в HTML/XML-атрибуты и текст.
 *
 * Амперсанд обрабатывается первым: если экранировать его после `<` или `"`,
 * амперсанды уже подставленных сущностей (`&lt;`, `&quot;`) были бы
 * экранированы повторно и в разметке появилось бы `&amp;lt;`.
 *
 * @param value - Строка для экранирования.
 * @returns Строка, в которой `&`, `"`, `<` и `>` заменены на HTML-сущности.
 */
const escapeAttr = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

/**
 * Создаёт метаданные статических страниц проектов по данным из `projects.json`.
 *
 * @param projects - Список проектов с полями `id`, `title`, `skills`.
 * @returns Метаданные для `/project/:id` каждого проекта.
 */
export const buildProjectPages = (projects: readonly ProjectMetaSource[]): readonly PageMeta[] =>
  projects.map((project) => ({
    path: `/project/${project.id}`,
    title: `${project.title} — Portfolio`,
    description: `Skills: ${project.skills}`,
  }));

/**
 * Читает данные проектов из JSON. Плагин работает в Node, поэтому читает файл
 * напрямую, а не импортирует `src/shared/constants/projects.ts` с `import.meta.glob`.
 *
 * @param root - Корень проекта (совпадает с `config.root` в Vite).
 * @returns Список проектов для генерации страниц.
 * @throws {TypeError} Если JSON не является массивом или проект имеет неверные поля.
 */
export const readProjects = (root: string): ProjectMetaSource[] => {
  const file = path.join(root, PROJECTS_DATA_PATH);
  const raw: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));

  if (!Array.isArray(raw)) {
    throw new TypeError(`${PROJECTS_DATA_PATH} must contain an array of projects`);
  }

  return raw.map((project: unknown, index) => {
    if (
      typeof project !== 'object' ||
      project === null ||
      !('id' in project) ||
      typeof project.id !== 'number' ||
      !('title' in project) ||
      typeof project.title !== 'string' ||
      !('skills' in project) ||
      typeof project.skills !== 'string'
    ) {
      throw new TypeError(`${PROJECTS_DATA_PATH}: invalid project at index ${index}`);
    }

    return { id: project.id, title: project.title, skills: project.skills };
  });
};

/**
 * Подставляет на место маркера в шаблоне title, description, robots, canonical
 * и Open Graph для конкретной страницы. Нужно для краулеров, которые не выполняют JavaScript.
 *
 * Значение `robots` зависит от флага `page.noindex`: для страницы контактов
 * в собранный HTML попадает `noindex, nofollow`, поэтому поисковые системы
 * не должны показывать её в выдаче и переходить по её ссылкам.
 *
 * @throws если в шаблоне нет маркера `SEO_HEAD_MARKER`.
 */
export const renderHead = (template: string, page: PageMeta): string => {
  if (!template.includes(SEO_HEAD_MARKER)) {
    throw new Error(`index.html must contain ${SEO_HEAD_MARKER}`);
  }

  const url = buildUrl(page.path);
  // noindex + nofollow: страница не попадает в индекс, её ссылки не обходятся.
  const robots = page.noindex ? 'noindex, nofollow' : 'index, follow';
  // Для 404 canonical не выводится: страница не должна указывать на другой URL.
  const canonical =
    page.canonical === false ? [] : [`<link rel="canonical" href="${escapeAttr(url)}" />`];
  const tags = [
    `<title>${escapeAttr(page.title)}</title>`,
    `<meta name="description" content="${escapeAttr(page.description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    ...canonical,
    `<meta property="og:title" content="${escapeAttr(page.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(page.description)}" />`,
    `<meta property="og:url" content="${escapeAttr(url)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${escapeAttr(SITE_NAME)}" />`,
  ].join('\n    ');

  return template.replace(SEO_HEAD_MARKER, () => tags);
};

/** Текст robots.txt с указателем на sitemap. */
export const renderRobots = (): string =>
  ['User-agent: *', 'Disallow:', '', `Sitemap: ${SITE_URL}/sitemap.xml`, ''].join('\n');

/**
 * Правила fallback для статического хостинга (Netlify, Cloudflare Pages).
 *
 * Существующие файлы (`/projects/index.html`, `/project/15/index.html`) отдаются
 * напрямую, а всё остальное получает `404.html` с кодом 404. Это позволяет
 * не подменять неизвестные маршруты главной страницей и не терять статус 404.
 */
export const renderRedirects = (): string => '/* /404.html 404\n';

/**
 * Текст sitemap.xml для страниц, разрешённых к индексации.
 *
 * По умолчанию используются `INDEXABLE_PAGES`; плагин передаёт сюда ещё и
 * статические страницы проектов. Страницы с `noindex` (например, `/contacts`)
 * намеренно не попадают в карту сайта.
 *
 * @param pages - Страницы для карты сайта.
 * @returns Содержимое `sitemap.xml`.
 */
export const renderSitemap = (pages: readonly PageMeta[] = INDEXABLE_PAGES): string => {
  const urls = pages
    .map((page) => `  <url>\n    <loc>${escapeAttr(buildUrl(page.path))}</loc>\n  </url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
};

/**
 * Плагин Vite: после сборки создаёт статические HTML-файлы с мета-тегами,
 * `404.html`, правила fallback, `robots.txt` и `sitemap.xml`.
 *
 * HTML создаётся для всех страниц из `STATIC_PAGES`, включая закрытые через `noindex`:
 * краулер должен получить файл с мета-тегом `noindex`, иначе запрет индексации
 * просто не будет прочитан. Дополнительно генерируется `/project/:id/index.html`
 * для каждого проекта из `projects.json`, поэтому прямые ссылки на проекты
 * открываются на любом статическом хостинге без SPA-fallback.
 *
 * В sitemap попадают только индексируемые страницы: статические без `noindex`
 * и страницы проектов.
 */
export default function seoPlugin(): Plugin {
  let outDir = '';
  let rootDir = '';

  return {
    name: 'seo-prerender',
    apply: 'build',
    configResolved(config) {
      rootDir = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const template = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
      const projectPages = buildProjectPages(readProjects(rootDir));

      // Для каждой статической страницы — свой index.html с мета-тегами.
      for (const page of [...STATIC_PAGES, ...projectPages]) {
        const dir = path.join(outDir, page.path);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), renderHead(template, page));
      }

      // Fallback для GitHub Pages: хостинг отдаст этот файл с кодом 404,
      // а приложение внутри него покажет клиентскую страницу NotFound.
      fs.writeFileSync(path.join(outDir, '404.html'), renderHead(template, NOT_FOUND_PAGE));
      // Fallback для Netlify / Cloudflare Pages.
      fs.writeFileSync(path.join(outDir, '_redirects'), renderRedirects());

      fs.writeFileSync(path.join(outDir, 'robots.txt'), renderRobots());
      // sitemap.xml строится по индексируемым статическим и проектным страницам.
      fs.writeFileSync(
        path.join(outDir, 'sitemap.xml'),
        renderSitemap([...INDEXABLE_PAGES, ...projectPages]),
      );
    },
  };
}
