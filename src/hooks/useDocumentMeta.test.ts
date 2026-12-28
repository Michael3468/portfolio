import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { OG_IMAGE, SITE_NAME, SITE_URL, TWITTER_CARD } from '@/shared/constants/seo';

import { useDocumentMeta } from './useDocumentMeta';

/**
 * Тесты хука useDocumentMeta: проверяют title, description, robots,
 * canonical, Open Graph и Twitter Cards, а также обновление при смене параметров.
 */
describe('useDocumentMeta', () => {
  afterEach(() => {
    document.head.replaceChildren();
    document.title = '';
  });

  /**
   * Проверяет, что хук выставляет title и все основные мета-теги страницы.
   */
  it('sets title, description, canonical and Open Graph tags', () => {
    renderHook(() =>
      useDocumentMeta({ title: 'Projects — Portfolio', description: 'List', path: '/projects' }),
    );

    expect(document.title).toBe('Projects — Portfolio');
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute('content', 'List');
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'index, follow',
    );
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${SITE_URL}/projects`,
    );
    expect(document.querySelector('meta[property="og:title"]')).toHaveAttribute(
      'content',
      'Projects — Portfolio',
    );
    expect(document.querySelector('meta[property="og:url"]')).toHaveAttribute(
      'content',
      `${SITE_URL}/projects`,
    );
  });

  /**
   * Проверяет, что при noindex выставляется запрет индексации.
   */
  it('marks the page as noindex when requested', () => {
    renderHook(() =>
      useDocumentMeta({ title: '404', description: 'Not found', path: '/', noindex: true }),
    );

    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    );
  });

  /**
   * Проверяет, что повторный рендер обновляет существующие теги, а не создаёт дубликаты.
   */
  it('updates existing tags instead of duplicating them', () => {
    const { rerender } = renderHook(
      ({ title }: { title: string }) =>
        useDocumentMeta({ title, description: 'd', path: '/project/1' }),
      { initialProps: { title: 'First' } },
    );
    rerender({ title: 'Second' });

    expect(document.title).toBe('Second');
    expect(document.querySelectorAll('meta[property="og:title"]')).toHaveLength(1);
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
  });

  /**
   * Проверяет Open Graph-теги описания, типа и названия сайта.
   */
  it('sets Open Graph description, type and site name', () => {
    renderHook(() =>
      useDocumentMeta({ title: 'Contacts', description: 'Reach me', path: '/contacts' }),
    );

    expect(document.querySelector('meta[property="og:description"]')).toHaveAttribute(
      'content',
      'Reach me',
    );
    expect(document.querySelector('meta[property="og:type"]')).toHaveAttribute(
      'content',
      'website',
    );
    expect(document.querySelector('meta[property="og:site_name"]')).toHaveAttribute(
      'content',
      SITE_NAME,
    );
  });

  /**
   * Проверяет, что для проекта можно задать тип Open Graph `article`.
   */
  it('sets og:type to article for project pages', () => {
    renderHook(() =>
      useDocumentMeta({
        title: 'React Landing — Portfolio',
        description: 'Skills: React',
        path: '/project/15',
        ogType: 'article',
      }),
    );

    expect(document.querySelector('meta[property="og:type"]')).toHaveAttribute(
      'content',
      'article',
    );
  });

  /**
   * Проверяет Open Graph и Twitter Cards для изображения-превью.
   */
  it('sets Open Graph image and Twitter Cards tags', () => {
    renderHook(() =>
      useDocumentMeta({ title: 'Projects — Portfolio', description: 'List', path: '/projects' }),
    );

    const imageUrl = `${SITE_URL}${OG_IMAGE.path}`;
    expect(document.querySelector('meta[property="og:image"]')).toHaveAttribute(
      'content',
      imageUrl,
    );
    expect(document.querySelector('meta[property="og:image:width"]')).toHaveAttribute(
      'content',
      String(OG_IMAGE.width),
    );
    expect(document.querySelector('meta[property="og:image:height"]')).toHaveAttribute(
      'content',
      String(OG_IMAGE.height),
    );
    expect(document.querySelector('meta[property="og:image:type"]')).toHaveAttribute(
      'content',
      OG_IMAGE.type,
    );
    expect(document.querySelector('meta[property="og:image:alt"]')).toHaveAttribute(
      'content',
      OG_IMAGE.alt,
    );
    expect(document.querySelector('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      TWITTER_CARD,
    );
    expect(document.querySelector('meta[name="twitter:title"]')).toHaveAttribute(
      'content',
      'Projects — Portfolio',
    );
    expect(document.querySelector('meta[name="twitter:description"]')).toHaveAttribute(
      'content',
      'List',
    );
    expect(document.querySelector('meta[name="twitter:image"]')).toHaveAttribute(
      'content',
      imageUrl,
    );
    expect(document.querySelector('meta[name="twitter:image:alt"]')).toHaveAttribute(
      'content',
      OG_IMAGE.alt,
    );
  });

  /**
   * Проверяет, что при смене `path` обновляются canonical и `og:url`,
   * а дубликаты тегов не создаются.
   */
  it('updates canonical and og:url when the path changes', () => {
    const { rerender } = renderHook(
      ({ path }: { readonly path: string }) =>
        useDocumentMeta({ title: 'Title', description: 'd', path }),
      { initialProps: { path: '/projects' } },
    );

    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${SITE_URL}/projects`,
    );

    rerender({ path: '/contacts' });

    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${SITE_URL}/contacts`,
    );
    expect(document.querySelector('meta[property="og:url"]')).toHaveAttribute(
      'content',
      `${SITE_URL}/contacts`,
    );
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.querySelectorAll('meta[property="og:url"]')).toHaveLength(1);
  });

  /**
   * Проверяет, что при `canonical: false` тег canonical удаляется (страница 404).
   */
  it('removes canonical when the page disables it', () => {
    const { rerender } = renderHook(
      ({ canonical }: { readonly canonical: boolean }) =>
        useDocumentMeta({ title: '404', description: 'd', path: '/', canonical }),
      { initialProps: { canonical: true } },
    );

    expect(document.querySelector('link[rel="canonical"]')).toBeInTheDocument();

    rerender({ canonical: false });

    expect(document.querySelector('link[rel="canonical"]')).not.toBeInTheDocument();
  });

  /**
   * Проверяет переключение директивы robots при изменении `noindex`.
   */
  it('switches the robots directive when noindex changes', () => {
    const { rerender } = renderHook(
      ({ noindex }: { readonly noindex: boolean }) =>
        useDocumentMeta({ title: 'Title', description: 'd', path: '/', noindex }),
      { initialProps: { noindex: true } },
    );

    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    );

    rerender({ noindex: false });

    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'index, follow',
    );
  });

  /**
   * Проверяет, что для главной и страницы проектов JSON-LD подставляется
   * автоматически по пути страницы.
   */
  it('adds default JSON-LD for the home and projects pages', () => {
    const { rerender } = renderHook(
      ({ path }: { readonly path: string }) =>
        useDocumentMeta({ title: 'Title', description: 'd', path }),
      { initialProps: { path: '/' } },
    );

    const homeJsonLd = JSON.parse(
      document.querySelector('script[type="application/ld+json"]')?.textContent ?? '',
    ) as { readonly '@graph': readonly { readonly '@type': string }[] };
    expect(homeJsonLd['@graph'].map((node) => node['@type'])).toEqual(
      expect.arrayContaining(['Person', 'WebSite']),
    );

    rerender({ path: '/projects' });

    const projectsScripts = document.querySelectorAll('script[type="application/ld+json"]');
    expect(projectsScripts).toHaveLength(1);
    const projectsJsonLd = JSON.parse(projectsScripts[0].textContent ?? '') as {
      readonly '@graph': readonly { readonly '@type': string }[];
    };
    expect(projectsJsonLd['@graph'].map((node) => node['@type'])).toEqual(
      expect.arrayContaining(['CollectionPage', 'BreadcrumbList']),
    );
  });

  /**
   * Проверяет, что переданный JSON-LD (например, для страницы проекта)
   * выводится и обновляется без дубликатов.
   */
  it('sets and updates explicit JSON-LD without duplicating the script', () => {
    const { rerender } = renderHook(
      ({ title }: { readonly title: string }) =>
        useDocumentMeta({
          title,
          description: 'd',
          path: '/project/15',
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [{ '@type': 'CreativeWork', name: title }],
          },
        }),
      { initialProps: { title: 'First' } },
    );

    expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
    expect(document.querySelector('script[type="application/ld+json"]')).toHaveTextContent(
      '"name":"First"',
    );

    rerender({ title: 'Second' });

    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).toHaveTextContent('"name":"Second"');
  });

  /**
   * Проверяет, что на noindex-странице (контакты, 404) JSON-LD удаляется,
   * а на следующей индексируемой странице создаётся заново.
   */
  it('removes JSON-LD on noindex pages and restores it on navigation back', () => {
    interface PageState {
      readonly path: string;
      readonly noindex?: boolean;
      readonly canonical?: boolean;
    }

    const { rerender } = renderHook(
      ({ path, noindex, canonical }: PageState) =>
        useDocumentMeta({ title: 'Title', description: 'd', path, noindex, canonical }),
      { initialProps: { path: '/' } as PageState },
    );

    expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);

    rerender({ path: '/contacts', noindex: true });
    expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(0);

    rerender({ path: '/', noindex: false });
    expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);

    rerender({ path: '/', noindex: false, canonical: false });
    expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(0);
  });
});
