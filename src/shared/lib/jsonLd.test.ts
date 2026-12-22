import { describe, expect, it } from 'vitest';

import { SITE_URL } from '@/shared/constants/seo';

import {
  buildHomeJsonLd,
  buildPageJsonLd,
  buildProjectJsonLd,
  buildProjectsJsonLd,
  serializeJsonLd,
} from './jsonLd';

/**
 * Находит узел графа по типу schema.org.
 *
 * @param document - Документ JSON-LD.
 * @param type - Значение `@type` искомого узла.
 * @returns Узел графа.
 */
const findNode = (
  document: { readonly '@graph': readonly Record<string, unknown>[] },
  type: string,
) => document['@graph'].find((node) => node['@type'] === type);

/**
 * Тесты генерации JSON-LD для страниц сайта.
 */
describe('JSON-LD builders', () => {
  /**
   * Проверяет, что главная страница содержит Person и WebSite с абсолютными URL
   * и ссылкой на профиль GitHub.
   */
  it('builds Person and WebSite for the home page', () => {
    const jsonLd = buildHomeJsonLd();

    expect(jsonLd['@context']).toBe('https://schema.org');
    expect(findNode(jsonLd, 'Person')).toMatchObject({
      '@id': `${SITE_URL}/#person`,
      name: 'Mikhail',
      jobTitle: 'Full-Stack Developer',
      url: `${SITE_URL}/`,
      sameAs: ['https://github.com/Michael3468'],
    });
    expect(findNode(jsonLd, 'WebSite')).toMatchObject({
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: 'Portfolio',
      inLanguage: 'en',
      author: { '@id': `${SITE_URL}/#person` },
      publisher: { '@id': `${SITE_URL}/#person` },
    });
  });

  /**
   * Проверяет, что переданный адрес сайта используется во всех ссылках JSON-LD.
   */
  it('uses the provided site URL', () => {
    const siteUrl = 'https://staging.example.test';
    const jsonLd = buildHomeJsonLd(siteUrl);

    expect(findNode(jsonLd, 'Person')).toMatchObject({
      '@id': `${siteUrl}/#person`,
      url: `${siteUrl}/`,
      image: `${siteUrl}/og-image.png`,
    });
    expect(findNode(jsonLd, 'WebSite')).toMatchObject({
      '@id': `${siteUrl}/#website`,
      url: `${siteUrl}/`,
    });
  });

  /**
   * Проверяет, что страница проектов получает CollectionPage и BreadcrumbList
   * с цепочкой Home → Projects.
   */
  it('builds CollectionPage and BreadcrumbList for the projects page', () => {
    const jsonLd = buildProjectsJsonLd();

    expect(findNode(jsonLd, 'CollectionPage')).toMatchObject({
      '@id': `${SITE_URL}/projects#webpage`,
      url: `${SITE_URL}/projects`,
      name: 'Projects — Portfolio',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#person` },
    });
    expect(findNode(jsonLd, 'BreadcrumbList')).toEqual({
      '@type': 'BreadcrumbList',
      '@id': `${SITE_URL}/projects#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${SITE_URL}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Projects',
          item: `${SITE_URL}/projects`,
        },
      ],
    });
  });

  /**
   * Проверяет, что страница проекта содержит CreativeWork с данными проекта
   * (включая ссылки GitHub и Live Demo) и BreadcrumbList из трёх пунктов.
   */
  it('builds CreativeWork and BreadcrumbList for a project page', () => {
    const jsonLd = buildProjectJsonLd({
      id: 15,
      title: 'React Landing',
      skills: 'React, TailwindCSS, Vite',
      gitHubLink: 'https://github.com/Michael3468/bank-modern',
      liveDemo: 'https://bank-modern-rhccoder.vercel.app/',
    });

    expect(findNode(jsonLd, 'CreativeWork')).toMatchObject({
      '@id': `${SITE_URL}/project/15#creativework`,
      url: `${SITE_URL}/project/15`,
      name: 'React Landing',
      description: 'Skills: React, TailwindCSS, Vite',
      author: { '@id': `${SITE_URL}/#person` },
      isPartOf: { '@id': `${SITE_URL}/#website` },
      codeRepository: 'https://github.com/Michael3468/bank-modern',
      sameAs: ['https://bank-modern-rhccoder.vercel.app/'],
    });
    expect(findNode(jsonLd, 'BreadcrumbList')).toMatchObject({
      '@id': `${SITE_URL}/project/15#breadcrumb`,
      itemListElement: [
        { name: 'Home', item: `${SITE_URL}/` },
        { name: 'Projects', item: `${SITE_URL}/projects` },
        { name: 'React Landing', item: `${SITE_URL}/project/15` },
      ],
    });
  });

  /**
   * Проверяет, что без ссылок GitHub и Live Demo необязательные поля CreativeWork
   * не выводятся.
   */
  it('omits optional CreativeWork fields when project links are missing', () => {
    const jsonLd = buildProjectJsonLd({
      id: 21,
      title: 'Vue Landing',
      skills: 'Vue, TypeScript, Vite',
    });

    const creativeWork = findNode(jsonLd, 'CreativeWork');
    expect(creativeWork).not.toHaveProperty('codeRepository');
    expect(creativeWork).not.toHaveProperty('sameAs');
  });

  /**
   * Проверяет выбор JSON-LD по пути страницы.
   */
  it('resolves JSON-LD for home and projects pages only', () => {
    expect(buildPageJsonLd('/')).toEqual(buildHomeJsonLd());
    expect(buildPageJsonLd('/projects')).toEqual(buildProjectsJsonLd());
    expect(buildPageJsonLd('/contacts')).toBeUndefined();
  });

  /**
   * Проверяет, что сериализация экранирует `<`, чтобы JSON не закрыл тег script.
   */
  it('escapes opening angle brackets when serializing', () => {
    const serialized = serializeJsonLd({
      '@context': 'https://schema.org',
      '@graph': [{ '@type': 'Thing', name: '</script><script>alert(1)</script>' }],
    });

    expect(serialized).toContain('\\u003c/script>');
    expect(serialized).not.toContain('<');
    expect(JSON.parse(serialized)).toMatchObject({
      '@graph': [{ name: '</script><script>alert(1)</script>' }],
    });
  });
});
