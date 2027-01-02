import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

import {
  buildUrl,
  INDEXABLE_PAGES,
  NOT_FOUND_PAGE,
  OG_IMAGE,
  type PageMeta,
  SITE_NAME,
  SITE_URL,
  STATIC_PAGES,
  TWITTER_CARD,
} from '../src/shared/constants/seo.js';
import { buildPageJsonLd, buildProjectJsonLd, serializeJsonLd } from '../src/shared/lib/jsonLd.js';
import { validateProjects, type ProjectData } from '../src/shared/lib/validateProjects.js';

/** Маркер в index.html, на место которого плагин вставляет мета-теги страницы. */
export const SEO_HEAD_MARKER = '<!--seo-head-->';

/** Путь к данным проектов относительно корня проекта. */
export const PROJECTS_DATA_PATH = 'src/shared/data/projects.json';

/** Каталог изображений проектов относительно корня проекта. */
export const PROJECTS_IMAGES_DIR = 'src/shared/assets/img';

/** Поля проекта, ссылающиеся на файлы изображений в `PROJECTS_IMAGES_DIR`. */
const IMAGE_FIELDS = ['img', 'bigImg', 'bigImgSmall'] as const;

/** Поля проекта, которые нужны для генерации статической страницы. */
export interface ProjectMetaSource {
  readonly id: number;
  readonly title: string;
  readonly skills: string;
  readonly gitHubLink?: string;
  readonly liveDemo?: string;
  /** Дата последнего изменения данных проекта (`YYYY-MM-DD`) для `lastmod` в sitemap. */
  readonly updatedAt?: string;
}

/**
 * Экранирует специальные символы для вставки в HTML/XML-атрибуты и текст.
 *
 * Амперсанд обрабатывается первым: если экранировать его после `<` или `"`,
 * амперсанды уже подставленных сущностей (`&lt;`, `&quot;`) были бы
 * экранированы повторно и в разметке появилось бы `&amp;lt;`.
 *
 * Одинарная кавычка (`'`) экранируется для полноты: сейчас все атрибуты
 * записываются в двойных кавычках, поэтому она не обязательна, но так значение
 * остаётся безопасным, если атрибут когда-нибудь оформят через `'`.
 *
 * @param value - Строка для экранирования.
 * @returns Строка, в которой `&`, `"`, `'`, `<` и `>` заменены на HTML-сущности.
 */
const escapeAttr = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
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
    title: `${project.title} — ${SITE_NAME}`,
    description: `Skills: ${project.skills}`,
    ogType: 'article',
    ...(project.updatedAt === undefined ? {} : { lastmod: project.updatedAt }),
  }));

/**
 * Проверяет, что файлы изображений, на которые ссылаются поля `img`, `bigImg`
 * и `bigImgSmall`, действительно существуют в `src/shared/assets/img`.
 *
 * Общий валидатор проверяет только шаблон пути, поэтому опечатка в имени файла,
 * проходящая по шаблону (например, `projects/999.webp`), должна останавливать
 * сборку, а не проявляться битой картинкой в браузере.
 *
 * @param root - Корень проекта (совпадает с `config.root` в Vite).
 * @param projects - Проверенные записи `projects.json`.
 * @throws {TypeError} Если файл изображения не найден.
 */
const assertProjectImagesExist = (root: string, projects: readonly ProjectData[]): void => {
  for (const [index, project] of projects.entries()) {
    for (const field of IMAGE_FIELDS) {
      const relativePath = `${PROJECTS_IMAGES_DIR}/${project[field]}`;
      if (!fs.existsSync(path.join(root, relativePath))) {
        throw new TypeError(
          `${PROJECTS_DATA_PATH}: image file not found for ${field} at index ${index}: ${relativePath}`,
        );
      }
    }
  }
};

/**
 * Читает и валидирует данные проектов из JSON. Плагин работает в Node, поэтому
 * читает файл напрямую, а не импортирует `src/shared/constants/projects.ts` с
 * `import.meta.glob`. Используется тот же валидатор, что и на клиенте, поэтому
 * опечатка или небезопасная ссылка в данных ломают сборку.
 *
 * Дополнительно проверяется, что все файлы изображений (`img`, `bigImg`,
 * `bigImgSmall`) существуют в `src/shared/assets/img`: валидатор проверяет только
 * шаблон пути, поэтому без этой проверки несуществующий файл, проходящий по
 * шаблону, попал бы в сборку и дал битую картинку в браузере.
 *
 * @param root - Корень проекта (совпадает с `config.root` в Vite).
 * @returns Список проектов для генерации страниц.
 * @throws {TypeError} Если JSON не является массивом, проект имеет неверные поля
 * или файл изображения не найден.
 */
export const readProjects = (root: string): ProjectMetaSource[] => {
  const file = path.join(root, PROJECTS_DATA_PATH);
  const raw: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  const projects = validateProjects(raw, PROJECTS_DATA_PATH);

  assertProjectImagesExist(root, projects);

  return projects.map((project) => ({
    id: project.id,
    title: project.title,
    skills: project.skills,
    gitHubLink: project.gitHubLink,
    liveDemo: project.liveDemo,
    ...(project.updatedAt === undefined ? {} : { updatedAt: project.updatedAt }),
  }));
};

/**
 * Подставляет на место маркера в шаблоне title, description, robots, canonical,
 * Open Graph и Twitter Cards для конкретной страницы. Нужно для краулеров,
 * которые не выполняют JavaScript.
 *
 * Значение `robots` зависит от флага `page.noindex`: для страницы контактов
 * в собранный HTML попадает `noindex, nofollow`, поэтому поисковые системы
 * не должны показывать её в выдаче и переходить по её ссылкам.
 *
 * @param template - HTML-шаблон `index.html` с маркером `SEO_HEAD_MARKER`.
 * @param page - Метаданные страницы.
 * @param siteUrl - Базовый адрес сайта (по умолчанию `SITE_URL`).
 * @returns HTML с подставленными мета-тегами.
 * @throws если в шаблоне нет маркера `SEO_HEAD_MARKER`.
 */
export const renderHead = (
  template: string,
  page: PageMeta,
  siteUrl: string = SITE_URL,
): string => {
  if (!template.includes(SEO_HEAD_MARKER)) {
    throw new Error(`index.html must contain ${SEO_HEAD_MARKER}`);
  }

  const url = buildUrl(page.path, siteUrl);
  // noindex + nofollow: страница не попадает в индекс, её ссылки не обходятся.
  const robots = page.noindex ? 'noindex, nofollow' : 'index, follow';
  // Для 404 canonical не выводится: страница не должна указывать на другой URL.
  const canonical =
    page.canonical === false ? [] : [`<link rel="canonical" href="${escapeAttr(url)}" />`];
  const imageUrl = escapeAttr(buildUrl(OG_IMAGE.path, siteUrl));
  const jsonLd =
    page.jsonLd ??
    (page.noindex || page.canonical === false ? undefined : buildPageJsonLd(page.path, siteUrl));
  const jsonLdTag = jsonLd
    ? [`<script type="application/ld+json">${serializeJsonLd(jsonLd)}</script>`]
    : [];
  const tags = [
    `<title>${escapeAttr(page.title)}</title>`,
    `<meta name="description" content="${escapeAttr(page.description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    ...canonical,
    `<meta property="og:title" content="${escapeAttr(page.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(page.description)}" />`,
    `<meta property="og:url" content="${escapeAttr(url)}" />`,
    `<meta property="og:type" content="${page.ogType ?? 'website'}" />`,
    `<meta property="og:site_name" content="${escapeAttr(SITE_NAME)}" />`,
    `<meta property="og:image" content="${imageUrl}" />`,
    `<meta property="og:image:width" content="${OG_IMAGE.width}" />`,
    `<meta property="og:image:height" content="${OG_IMAGE.height}" />`,
    `<meta property="og:image:type" content="${OG_IMAGE.type}" />`,
    `<meta property="og:image:alt" content="${escapeAttr(OG_IMAGE.alt)}" />`,
    `<meta name="twitter:card" content="${TWITTER_CARD}" />`,
    `<meta name="twitter:title" content="${escapeAttr(page.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(page.description)}" />`,
    `<meta name="twitter:image" content="${imageUrl}" />`,
    `<meta name="twitter:image:alt" content="${escapeAttr(OG_IMAGE.alt)}" />`,
    ...jsonLdTag,
  ].join('\n    ');

  return template.replace(SEO_HEAD_MARKER, () => tags);
};

/**
 * Текст robots.txt с указателем на sitemap.
 *
 * @param siteUrl - Базовый адрес сайта (по умолчанию `SITE_URL`).
 * @returns Содержимое robots.txt.
 */
export const renderRobots = (siteUrl: string = SITE_URL): string =>
  ['User-agent: *', 'Disallow:', '', `Sitemap: ${siteUrl}/sitemap.xml`, ''].join('\n');

/**
 * Правила fallback для статического хостинга (Netlify, Cloudflare Pages).
 *
 * Существующие файлы (`/projects/index.html`, `/project/15/index.html`) отдаются
 * напрямую, а всё остальное получает `404.html` с кодом 404. Это позволяет
 * не подменять неизвестные маршруты главной страницей и не терять статус 404.
 */
export const renderRedirects = (): string => '/* /404.html 404\n';

/**
 * Вычисляет SHA-256-хеш inline-скрипта темы из `index.html` в формате CSP.
 *
 * Хеш нужен, чтобы CSP разрешал единственный inline-скрипт (выбор темы до первой
 * отрисовки), не открывая `script-src 'unsafe-inline'` для всего остального.
 *
 * @param html - Содержимое `index.html`.
 * @returns Значение в формате `sha256-<base64>`.
 * @throws {Error} Если в шаблоне нет inline-скрипта темы.
 */
export const getThemeScriptHash = (html: string): string => {
  const [, themeScript] = html.match(/<script>([\s\S]*?)<\/script>/) ?? [];
  if (themeScript === undefined) {
    throw new Error('index.html must contain inline theme script');
  }
  return `sha256-${createHash('sha256').update(themeScript, 'utf8').digest('base64')}`;
};

/**
 * Собирает значение `Content-Security-Policy`, общее для всех хостингов.
 *
 * `style-src` обходится без `'unsafe-inline'`: React и framer-motion ставят
 * стили через CSSOM (`element.style.setProperty`), а такие изменения CSP
 * не блокирует. Запрещены только inline-атрибуты `style` в разметке и
 * элементы `<style>`, которых в сборке нет (проверяет `e2e/csp.e2e.ts`).
 *
 * @param scriptHash - Хеш inline-скрипта темы в формате `sha256-<base64>`.
 * @returns Строка CSP.
 */
export const buildContentSecurityPolicy = (scriptHash: string): string =>
  [
    "default-src 'self'",
    `script-src 'self' '${scriptHash}'`,
    "style-src 'self'",
    "font-src 'self'",
    "img-src 'self' data:",
    "connect-src 'none'",
    "manifest-src 'self'",
    "media-src 'none'",
    "worker-src 'none'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

/**
 * Список security-заголовков, применяемых на всех хостингах, поддержанных
 * конфигурацией (`deploy/nginx.conf.example`, `dist/_headers`, `vercel.json`).
 *
 * @param scriptHash - Хеш inline-скрипта темы в формате `sha256-<base64>`.
 * @returns Пары `[имя, значение]` заголовков.
 */
export const buildSecurityHeaders = (
  scriptHash: string,
): readonly (readonly [string, string])[] => [
  ['Content-Security-Policy', buildContentSecurityPolicy(scriptHash)],
  ['X-Content-Type-Options', 'nosniff'],
  ['X-Frame-Options', 'DENY'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['Strict-Transport-Security', 'max-age=31536000; includeSubDomains'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()'],
  ['Cross-Origin-Opener-Policy', 'same-origin'],
  ['Cross-Origin-Resource-Policy', 'same-origin'],
];

/**
 * Формирует файл `_headers` для Netlify и Cloudflare Pages: те же
 * security-заголовки, что и в Nginx, с актуальным хешем inline-скрипта темы.
 *
 * @param html - Содержимое `index.html`, из которого берётся хеш скрипта темы.
 * @returns Содержимое `_headers`.
 */
export const renderHeaders = (html: string): string => {
  const headers = buildSecurityHeaders(getThemeScriptHash(html))
    .map(([name, value]) => `  ${name}: ${value}`)
    .join('\n');
  return `/*\n${headers}\n`;
};

/**
 * Текст sitemap.xml для страниц, разрешённых к индексации.
 *
 * По умолчанию используются `INDEXABLE_PAGES`; плагин передаёт сюда ещё и
 * статические страницы проектов. Страницы с `noindex` (например, `/contacts`)
 * намеренно не попадают в карту сайта.
 *
 * `lastmod` выводится только для страниц с явно заданной датой `page.lastmod`:
 * так в карту не попадают недостоверные даты сборки.
 *
 * @param pages - Страницы для карты сайта.
 * @param siteUrl - Базовый адрес сайта (по умолчанию `SITE_URL`).
 * @returns Содержимое `sitemap.xml`.
 */
export const renderSitemap = (
  pages: readonly PageMeta[] = INDEXABLE_PAGES,
  siteUrl: string = SITE_URL,
): string => {
  const urls = pages
    .map((page) => {
      const lastmod = page.lastmod ? `\n    <lastmod>${escapeAttr(page.lastmod)}</lastmod>` : '';
      return `  <url>\n    <loc>${escapeAttr(buildUrl(page.path, siteUrl))}</loc>${lastmod}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
};

/**
 * Плагин Vite: после сборки создаёт статические HTML-файлы с мета-тегами,
 * `404.html`, правила fallback, `_headers`, `robots.txt` и `sitemap.xml`.
 *
 * HTML создаётся для всех страниц из `STATIC_PAGES`, включая закрытые через `noindex`:
 * краулер должен получить файл с мета-тегом `noindex`, иначе запрет индексации
 * просто не будет прочитан. Дополнительно генерируется `/project/:id/index.html`
 * для каждого проекта из `projects.json`, поэтому прямые ссылки на проекты
 * открываются на любом статическом хостинге без SPA-fallback.
 *
 * В sitemap попадают только индексируемые страницы: статические без `noindex`
 * и страницы проектов.
 *
 * @param siteUrl - Базовый адрес сайта (по умолчанию `SITE_URL`).
 */
export default function seoPlugin(siteUrl: string = SITE_URL): Plugin {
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
      const projects = readProjects(rootDir);
      const projectPages = buildProjectPages(projects).map((page, index) => ({
        ...page,
        jsonLd: buildProjectJsonLd(projects[index], siteUrl),
      }));

      // Для каждой статической страницы — свой index.html с мета-тегами.
      for (const page of [...STATIC_PAGES, ...projectPages]) {
        const dir = path.join(outDir, page.path);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), renderHead(template, page, siteUrl));
      }

      // Fallback для GitHub Pages: хостинг отдаст этот файл с кодом 404,
      // а приложение внутри него покажет клиентскую страницу NotFound.
      fs.writeFileSync(
        path.join(outDir, '404.html'),
        renderHead(template, NOT_FOUND_PAGE, siteUrl),
      );
      // Fallback для Netlify / Cloudflare Pages.
      fs.writeFileSync(path.join(outDir, '_redirects'), renderRedirects());
      // Security-заголовки для Netlify / Cloudflare Pages (хеш берётся из шаблона).
      fs.writeFileSync(path.join(outDir, '_headers'), renderHeaders(template));

      fs.writeFileSync(path.join(outDir, 'robots.txt'), renderRobots(siteUrl));
      // sitemap.xml строится по индексируемым статическим и проектным страницам.
      fs.writeFileSync(
        path.join(outDir, 'sitemap.xml'),
        renderSitemap([...INDEXABLE_PAGES, ...projectPages], siteUrl),
      );
    },
  };
}
