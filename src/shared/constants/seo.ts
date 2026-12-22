import type { JsonLdDocument } from '../types/types.js';
import { getSiteUrlFromEnv, type SiteUrlEnv } from './siteUrl.js';

const viteEnv = (import.meta as unknown as { readonly env?: SiteUrlEnv }).env;

/**
 * Базовый адрес сайта. На этапе сборки берётся из `VITE_SITE_URL` (если задан),
 * иначе используется продовый домен по умолчанию. Нужен для canonical, og:url,
 * sitemap.xml и robots.txt.
 */
export const SITE_URL = getSiteUrlFromEnv(viteEnv);

export const SITE_NAME = 'Portfolio';

/** Изображение для превью ссылок в соцсетях и мессенджерах (лежит в `public/`). */
export const OG_IMAGE = {
  path: '/og-image.png',
  width: 1200,
  height: 630,
  type: 'image/png',
  alt: 'Portfolio — Mikhail, Full-Stack Developer',
} as const;

/** Тип карточки Twitter с крупным превью-изображением. */
export const TWITTER_CARD = 'summary_large_image';

/** Цвета адресной строки / шапки браузера под каждую тему (совпадают с фоном страницы). */
export const THEME_COLORS = {
  light: '#c1c1c1',
  dark: '#252526',
} as const;

/** Тип страницы для Open Graph: обычная страница сайта или статья/проект. */
export type OpenGraphType = 'website' | 'article';

export interface PageMeta {
  readonly path: string;
  readonly title: string;
  readonly description: string;
  /**
   * Тип Open Graph (`og:type`). По умолчанию `website`;
   * для страниц проектов используется `article`.
   */
  readonly ogType?: OpenGraphType;
  /**
   * Дата последнего изменения содержимого страницы в формате `YYYY-MM-DD`.
   * Выводится в `sitemap.xml` как `<lastmod>`. Если дата неизвестна,
   * тег не добавляется: недостоверный `lastmod` поисковики игнорируют.
   */
  readonly lastmod?: string;
  /**
   * Запретить индексацию страницы поисковыми системами.
   *
   * При `true` и клиентский хук `useDocumentMeta`, и SEO-плагин при сборке
   * выставляют `<meta name="robots" content="noindex, nofollow" />`.
   * Такая страница также не попадает в `sitemap.xml` (см. `INDEXABLE_PAGES`),
   * но её HTML всё равно генерируется — иначе краулер не увидит сам запрет.
   */
  readonly noindex?: boolean;
  /**
   * Выводить ли `<link rel="canonical">`. По умолчанию `true`.
   *
   * Для страницы 404 canonical не нужен: она не является самостоятельной
   * страницей сайта и не должна указывать поисковику на какой-либо URL.
   */
  readonly canonical?: boolean;
  /**
   * Структурированные данные schema.org для страницы.
   *
   * Для главной и списка проектов SEO-плагин и хук `useDocumentMeta` строят
   * JSON-LD автоматически по пути; поле нужно для страниц, которым нужны
   * данные из контекста (например, `/project/:id` с CreativeWork и хлебными крошками).
   */
  readonly jsonLd?: JsonLdDocument;
}

/** Метаданные страницы 404 для неизвестных маршрутов. */
export const NOT_FOUND_PAGE: PageMeta = {
  path: '/404.html',
  title: '404 — Portfolio',
  description: 'The page you are looking for does not exist.',
  noindex: true,
  canonical: false,
};

/** Метаданные страницы для несуществующего id проекта. */
export const PROJECT_NOT_FOUND_PAGE: PageMeta = {
  path: '/',
  title: 'Project not found — Portfolio',
  description: 'The project you are looking for does not exist.',
  noindex: true,
  canonical: false,
};

/** Метаданные статических страниц. */
export const PAGES = {
  home: {
    path: '/',
    title: 'Portfolio — Mikhail, Full-Stack Developer',
    description: 'Portfolio of Mikhail — Full-Stack Developer: skills, projects and contacts.',
    lastmod: '2026-12-23',
  },
  projects: {
    path: '/projects',
    title: 'Projects — Portfolio',
    description: 'Projects and test tasks built with React, TypeScript and Vite.',
    lastmod: '2026-12-23',
  },
  contacts: {
    path: '/contacts',
    title: 'Contacts — Portfolio',
    description: 'Contact Mikhail: Telegram and email.',
    /*
     * Контактные данные (местоположение, Telegram и email) не должны попадать
     * в поисковую выдачу. Отдельного «noindex» для строки текста не существует,
     * поэтому закрываем от индексации всю страницу контактов.
     */
    noindex: true,
  },
} as const satisfies Record<string, PageMeta>;

/**
 * Статические страницы: для них создаются HTML-файлы с мета-тегами при сборке.
 *
 * Список намеренно включает и страницы с `noindex`: такой HTML нужен, чтобы
 * краулер получил сам запрет индексации. Исключение из индекса делает тег
 * `robots`, а не отсутствие файла.
 */
export const STATIC_PAGES: readonly PageMeta[] = Object.values(PAGES);

/**
 * Страницы, которые разрешено индексировать: только они попадают в `sitemap.xml`.
 *
 * Страницы с `noindex` исключены из карты сайта, чтобы не давать поисковикам
 * противоречивый сигнал: sitemap приглашает страницу в индекс, а мета-тег её запрещает.
 */
export const INDEXABLE_PAGES: readonly PageMeta[] = STATIC_PAGES.filter((page) => !page.noindex);

/**
 * Полный URL для указанного пути сайта.
 *
 * @param path - Путь страницы, например `/projects`.
 * @param siteUrl - Базовый адрес сайта (по умолчанию `SITE_URL`).
 * @returns Полный URL.
 */
export const buildUrl = (path: string, siteUrl: string = SITE_URL): string => `${siteUrl}${path}`;
