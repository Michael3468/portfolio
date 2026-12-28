import { describe, expect, it } from 'vitest';

import {
  buildUrl,
  DEFAULT_SITE_URL,
  getSiteUrlFromEnv,
  GITHUB_PROFILE_URL,
  INDEXABLE_PAGES,
  normalizeSiteUrl,
  NOT_FOUND_PAGE,
  OG_IMAGE,
  PAGES,
  PROJECT_NOT_FOUND_PAGE,
  projects,
  projectsList,
  resolveImage,
  resolveSiteUrl,
  SITE_NAME,
  SITE_URL,
  STATIC_PAGES,
  testTasksList,
  THEME_COLORS,
  TWITTER_CARD,
} from './index';

/**
 * Тесты barrel-файла `src/shared/constants/index.ts`.
 * Проверяет, что все ожидаемые экспорты доступны.
 */
describe('shared/constants index exports', () => {
  /**
   * Проверяет, что projects экспортирован и является массивом.
   */
  it('exports projects as an array', () => {
    expect(Array.isArray(projects)).toBe(true);
    expect(projects.length).toBeGreaterThan(0);
  });

  /**
   * Проверяет, что projectsList экспортирован и является массивом.
   */
  it('exports projectsList as an array', () => {
    expect(Array.isArray(projectsList)).toBe(true);
  });

  /**
   * Проверяет, что testTasksList экспортирован и является массивом.
   */
  it('exports testTasksList as an array', () => {
    expect(Array.isArray(testTasksList)).toBe(true);
  });

  /**
   * Проверяет, что resolveImage экспортирован из барреля.
   */
  it('exports resolveImage', () => {
    expect(typeof resolveImage).toBe('function');
  });

  /**
   * Проверяет, что ссылка на профиль GitHub экспортирована из барреля.
   */
  it('exports the GitHub profile URL', () => {
    expect(GITHUB_PROFILE_URL).toBe('https://github.com/Michael3468');
  });

  /**
   * Проверяет, что SEO-константы и утилита buildUrl экспортированы из барреля.
   */
  it('exports SEO constants and helpers', () => {
    expect(typeof SITE_URL).toBe('string');
    expect(SITE_NAME).toBe('Portfolio');
    expect(PAGES.home.path).toBe('/');
    expect(STATIC_PAGES).toHaveLength(Object.keys(PAGES).length);
    expect(INDEXABLE_PAGES.every((page) => !page.noindex)).toBe(true);
    expect(NOT_FOUND_PAGE.noindex).toBe(true);
    expect(PROJECT_NOT_FOUND_PAGE.noindex).toBe(true);
    expect(OG_IMAGE.path).toBe('/og-image.png');
    expect(TWITTER_CARD).toBe('summary_large_image');
    expect(THEME_COLORS.dark).toBe('#252526');
    expect(buildUrl('/projects')).toBe(`${SITE_URL}/projects`);
  });

  /**
   * Проверяет, что константы и утилиты адреса сайта экспортированы из барреля.
   */
  it('exports site URL constants and helpers', () => {
    expect(DEFAULT_SITE_URL).toBe('https://portfolio-react.layero.app');
    expect(normalizeSiteUrl('https://example.test/')).toBe('https://example.test');
    expect(resolveSiteUrl('')).toBe(DEFAULT_SITE_URL);
    expect(getSiteUrlFromEnv({ VITE_SITE_URL: 'https://preview.example.test/' })).toBe(
      'https://preview.example.test',
    );
  });
});
