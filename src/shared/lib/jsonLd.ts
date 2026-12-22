import { buildUrl, OG_IMAGE, PAGES, SITE_NAME, SITE_URL } from '../constants/seo.js';
import type { JsonLdDocument, JsonLdNode, JsonLdProject } from '../types/types.js';

const SCHEMA_CONTEXT = 'https://schema.org';
const SITE_LANGUAGE = 'en';
const PERSON_NAME = 'Mikhail';
const PERSON_JOB_TITLE = 'Full-Stack Developer';
const PERSON_GITHUB_URL = 'https://github.com/Michael3468';

/**
 * Идентификатор узла Person в графе JSON-LD.
 *
 * @param siteUrl - Базовый адрес сайта.
 * @returns Абсолютный IRI узла Person.
 */
const getPersonId = (siteUrl: string): string => `${siteUrl}/#person`;

/**
 * Идентификатор узла WebSite в графе JSON-LD.
 *
 * @param siteUrl - Базовый адрес сайта.
 * @returns Абсолютный IRI узла WebSite.
 */
const getWebsiteId = (siteUrl: string): string => `${siteUrl}/#website`;

/**
 * Создаёт узел Person с данными автора портфолио.
 *
 * Контакты (Telegram, email, местоположение) в разметку не попадают:
 * страница `/contacts` закрыта от индексации через `noindex`.
 *
 * @param siteUrl - Базовый адрес сайта.
 * @returns Узел schema.org Person.
 */
const buildPersonNode = (siteUrl: string): JsonLdNode => ({
  '@type': 'Person',
  '@id': getPersonId(siteUrl),
  name: PERSON_NAME,
  jobTitle: PERSON_JOB_TITLE,
  url: buildUrl(PAGES.home.path, siteUrl),
  image: buildUrl(OG_IMAGE.path, siteUrl),
  sameAs: [PERSON_GITHUB_URL],
});

/**
 * Создаёт узел WebSite с названием, описанием и ссылками на автора.
 *
 * @param siteUrl - Базовый адрес сайта.
 * @returns Узел schema.org WebSite.
 */
const buildWebsiteNode = (siteUrl: string): JsonLdNode => ({
  '@type': 'WebSite',
  '@id': getWebsiteId(siteUrl),
  url: buildUrl(PAGES.home.path, siteUrl),
  name: SITE_NAME,
  description: PAGES.home.description,
  inLanguage: SITE_LANGUAGE,
  author: { '@id': getPersonId(siteUrl) },
  publisher: { '@id': getPersonId(siteUrl) },
});

interface BreadcrumbItem {
  readonly name: string;
  readonly path: string;
}

/**
 * Создаёт узел BreadcrumbList для навигационной цепочки страницы.
 *
 * @param items - Пункты цепочки в порядке от главной к текущей странице.
 * @param pageUrl - Абсолютный URL текущей страницы (для `@id`).
 * @param siteUrl - Базовый адрес сайта.
 * @returns Узел schema.org BreadcrumbList.
 */
const buildBreadcrumbNode = (
  items: readonly BreadcrumbItem[],
  pageUrl: string,
  siteUrl: string,
): JsonLdNode => ({
  '@type': 'BreadcrumbList',
  '@id': `${pageUrl}#breadcrumb`,
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: buildUrl(item.path, siteUrl),
  })),
});

/**
 * Собирает JSON-LD главной страницы: Person и WebSite.
 *
 * @param siteUrl - Базовый адрес сайта (по умолчанию `SITE_URL`).
 * @returns Документ JSON-LD для `/`.
 */
export const buildHomeJsonLd = (siteUrl: string = SITE_URL): JsonLdDocument => ({
  '@context': SCHEMA_CONTEXT,
  '@graph': [buildPersonNode(siteUrl), buildWebsiteNode(siteUrl)],
});

/**
 * Собирает JSON-LD страницы проектов: Person, WebSite, CollectionPage
 * и BreadcrumbList (`Home → Projects`).
 *
 * @param siteUrl - Базовый адрес сайта (по умолчанию `SITE_URL`).
 * @returns Документ JSON-LD для `/projects`.
 */
export const buildProjectsJsonLd = (siteUrl: string = SITE_URL): JsonLdDocument => {
  const url = buildUrl(PAGES.projects.path, siteUrl);

  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      buildPersonNode(siteUrl),
      buildWebsiteNode(siteUrl),
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        url,
        name: PAGES.projects.title,
        description: PAGES.projects.description,
        inLanguage: SITE_LANGUAGE,
        isPartOf: { '@id': getWebsiteId(siteUrl) },
        about: { '@id': getPersonId(siteUrl) },
      },
      buildBreadcrumbNode(
        [
          { name: 'Home', path: PAGES.home.path },
          { name: 'Projects', path: PAGES.projects.path },
        ],
        url,
        siteUrl,
      ),
    ],
  };
};

/**
 * Собирает JSON-LD страницы проекта: Person, WebSite, CreativeWork
 * и BreadcrumbList (`Home → Projects → проект`).
 *
 * @param project - Данные проекта.
 * @param siteUrl - Базовый адрес сайта (по умолчанию `SITE_URL`).
 * @returns Документ JSON-LD для `/project/:id`.
 */
export const buildProjectJsonLd = (
  project: JsonLdProject,
  siteUrl: string = SITE_URL,
): JsonLdDocument => {
  const projectPath = `/project/${project.id}`;
  const url = buildUrl(projectPath, siteUrl);

  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      buildPersonNode(siteUrl),
      buildWebsiteNode(siteUrl),
      {
        '@type': 'CreativeWork',
        '@id': `${url}#creativework`,
        url,
        name: project.title,
        description: `Skills: ${project.skills}`,
        inLanguage: SITE_LANGUAGE,
        author: { '@id': getPersonId(siteUrl) },
        isPartOf: { '@id': getWebsiteId(siteUrl) },
        ...(project.gitHubLink ? { codeRepository: project.gitHubLink } : {}),
        ...(project.liveDemo ? { sameAs: [project.liveDemo] } : {}),
      },
      buildBreadcrumbNode(
        [
          { name: 'Home', path: PAGES.home.path },
          { name: 'Projects', path: PAGES.projects.path },
          { name: project.title, path: projectPath },
        ],
        url,
        siteUrl,
      ),
    ],
  };
};

/**
 * Подбирает JSON-LD по пути статической страницы.
 *
 * Для главной и списка проектов возвращает соответствующий документ,
 * для остальных путей — `undefined` (например, `/contacts` закрыта от индексации
 * и структурированные данные ей не нужны).
 *
 * @param path - Путь страницы, например `/projects`.
 * @param siteUrl - Базовый адрес сайта (по умолчанию `SITE_URL`).
 * @returns Документ JSON-LD или `undefined`.
 */
export const buildPageJsonLd = (
  path: string,
  siteUrl: string = SITE_URL,
): JsonLdDocument | undefined => {
  if (path === PAGES.home.path) {
    return buildHomeJsonLd(siteUrl);
  }
  if (path === PAGES.projects.path) {
    return buildProjectsJsonLd(siteUrl);
  }
  return undefined;
};

/**
 * Сериализует JSON-LD для вставки в `<script type="application/ld+json">`.
 *
 * Символ `<` экранируется как `\u003c`, чтобы строка не могла закрыть тег
 * `</script>` и не ломала HTML-разметку.
 *
 * @param jsonLd - Документ JSON-LD.
 * @returns Строка JSON, безопасная для вставки внутрь script-тега.
 */
export const serializeJsonLd = (jsonLd: JsonLdDocument): string =>
  JSON.stringify(jsonLd).replace(/</g, '\\u003c');
