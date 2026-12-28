import { useEffect } from 'react';

import {
  buildUrl,
  OG_IMAGE,
  type OpenGraphType,
  SITE_NAME,
  TWITTER_CARD,
} from '@/shared/constants/seo';
import { buildPageJsonLd, serializeJsonLd } from '@/shared/lib';
import type { JsonLdDocument } from '@/shared/types';

export interface DocumentMeta {
  readonly title: string;
  readonly description: string;
  /** Путь страницы, например `/projects`. */
  readonly path: string;
  /**
   * Тип Open Graph (`og:type`). По умолчанию `website`;
   * для страниц проектов используется `article`.
   */
  readonly ogType?: OpenGraphType;
  /**
   * Если `true`, страница закрывается от индексации:
   * выставляется `<meta name="robots" content="noindex, nofollow" />`.
   * Используется, например, для страницы контактов и 404.
   */
  readonly noindex?: boolean;
  /**
   * Выводить ли `<link rel="canonical">`. По умолчанию `true`.
   * Для 404 canonical не нужен: страница не должна указывать на другой URL.
   */
  readonly canonical?: boolean;
  /**
   * JSON-LD для страницы. Если не передан, для `/` и `/projects`
   * документ подбирается по пути, а для noindex-страниц удаляется.
   */
  readonly jsonLd?: JsonLdDocument;
}

/**
 * Создаёт или обновляет `<meta>` в `<head>`.
 *
 * Если тег с такими `attr` и `key` уже есть, обновляется только его `content`;
 * иначе создаётся новый `<meta>` и добавляется в `<head>`.
 *
 * Значение `key` подставляется прямо в CSS-селектор, поэтому должно быть
 * внутренней константой (`description`, `og:title` и т. п.), а не пользовательским
 * вводом: тогда селектор `meta[attr="key"]` не сможет быть сломан спецсимволами.
 *
 * @param attr - Атрибут поиска: `name` или `property` (для Open Graph).
 * @param key - Внутренняя константа — значение атрибута, например `description`
 *   или `og:title`.
 * @param content - Значение `content`.
 * @returns {void}
 */
export const upsertMeta = (attr: 'name' | 'property', key: string, content: string): void => {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  element.content = content;
};

/**
 * Создаёт или обновляет `<link rel="canonical">` в `<head>`.
 *
 * @param href - Абсолютный URL страницы.
 * @returns {void}
 */
const upsertCanonical = (href: string): void => {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.rel = 'canonical';
    document.head.appendChild(element);
  }
  element.href = href;
};

/**
 * Удаляет canonical, чтобы после перехода на 404 не остался URL прошлой страницы.
 *
 * @returns {void}
 */
const removeCanonical = (): void => {
  document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.remove();
};

/** Селектор тега JSON-LD в `<head>`. */
const JSON_LD_SELECTOR = 'script[type="application/ld+json"]';

/**
 * Создаёт или обновляет `<script type="application/ld+json">` в `<head>`.
 *
 * @param content - Сериализованный JSON-LD.
 * @returns {void}
 */
const upsertJsonLd = (content: string): void => {
  let element = document.head.querySelector<HTMLScriptElement>(JSON_LD_SELECTOR);
  if (!element) {
    element = document.createElement('script');
    element.type = 'application/ld+json';
    document.head.appendChild(element);
  }
  element.textContent = content;
};

/**
 * Удаляет JSON-LD, чтобы после SPA-перехода не остались данные прошлой страницы.
 *
 * @returns {void}
 */
const removeJsonLd = (): void => {
  document.head.querySelectorAll(JSON_LD_SELECTOR).forEach((element) => element.remove());
};

/**
 * Выставляет title, description, robots, canonical, Open Graph, Twitter Cards
 * и JSON-LD для текущей страницы.
 *
 * Теги создаются или обновляются в `<head>` при монтировании и при изменении
 * переданных метаданных. Хук работает на клиенте: для краулеров, которые
 * не выполняют JavaScript, теги дополнительно прописываются при сборке
 * (см. vite-plugins/seo.ts).
 *
 * @param meta - Метаданные страницы.
 * @returns {void}
 */
export const useDocumentMeta = ({
  title,
  description,
  path,
  ogType = 'website',
  noindex = false,
  canonical = true,
  jsonLd,
}: DocumentMeta): void => {
  const resolvedJsonLd = jsonLd ?? (noindex || !canonical ? undefined : buildPageJsonLd(path));
  const jsonLdText = resolvedJsonLd ? serializeJsonLd(resolvedJsonLd) : '';

  useEffect(() => {
    const url = buildUrl(path);
    const imageUrl = buildUrl(OG_IMAGE.path);

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    if (canonical) {
      upsertCanonical(url);
    } else {
      removeCanonical();
    }
    if (jsonLdText) {
      upsertJsonLd(jsonLdText);
    } else {
      removeJsonLd();
    }
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:image', imageUrl);
    upsertMeta('property', 'og:image:width', String(OG_IMAGE.width));
    upsertMeta('property', 'og:image:height', String(OG_IMAGE.height));
    upsertMeta('property', 'og:image:type', OG_IMAGE.type);
    upsertMeta('property', 'og:image:alt', OG_IMAGE.alt);
    upsertMeta('name', 'twitter:card', TWITTER_CARD);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', imageUrl);
    upsertMeta('name', 'twitter:image:alt', OG_IMAGE.alt);
  }, [title, description, path, ogType, noindex, canonical, jsonLdText]);
};
