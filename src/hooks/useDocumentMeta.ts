import { useEffect } from 'react';

import { buildUrl, OG_IMAGE, SITE_NAME, TWITTER_CARD } from '@/shared/constants/seo';

export interface DocumentMeta {
  readonly title: string;
  readonly description: string;
  /** Путь страницы, например `/projects`. */
  readonly path: string;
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
}

/**
 * Создаёт или обновляет `<meta>` в `<head>`.
 *
 * @param attr - Атрибут поиска: `name` или `property` (для Open Graph).
 * @param key - Значение атрибута, например `description` или `og:title`.
 * @param content - Значение `content`.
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

const upsertCanonical = (href: string): void => {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.rel = 'canonical';
    document.head.appendChild(element);
  }
  element.href = href;
};

/** Удаляет canonical, чтобы после перехода на 404 не остался URL прошлой страницы. */
const removeCanonical = (): void => {
  document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.remove();
};

/**
 * Выставляет title, description, robots, canonical, Open Graph и Twitter Cards
 * для текущей страницы. Работает на клиенте: для краулеров, которые не выполняют
 * JavaScript, теги дополнительно прописываются при сборке (см. vite-plugins/seo.ts).
 *
 * @param meta - Метаданные страницы.
 */
export const useDocumentMeta = ({
  title,
  description,
  path,
  noindex = false,
  canonical = true,
}: DocumentMeta): void => {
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
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:type', 'website');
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
  }, [title, description, path, noindex, canonical]);
};
