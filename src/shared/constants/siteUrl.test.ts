import { describe, expect, it } from 'vitest';

import { DEFAULT_SITE_URL, getSiteUrlFromEnv, normalizeSiteUrl, resolveSiteUrl } from './siteUrl';

/**
 * Тесты констант и утилит базового адреса сайта из `siteUrl.ts`.
 * Проверяют домен по умолчанию, нормализацию, валидацию и чтение из env.
 */
describe('DEFAULT_SITE_URL', () => {
  /**
   * Проверяет, что домен по умолчанию — продовый адрес без завершающего слэша.
   */
  it('is the production domain without a trailing slash', () => {
    expect(DEFAULT_SITE_URL).toBe('https://portfolio-react.layero.app');
    expect(DEFAULT_SITE_URL.endsWith('/')).toBe(false);
  });
});

/**
 * Тесты функции normalizeSiteUrl.
 */
describe('normalizeSiteUrl', () => {
  /**
   * Проверяет удаление пробелов и завершающих слэшей.
   */
  it('trims spaces and trailing slashes', () => {
    expect(normalizeSiteUrl('  https://portfolio-react.layero.app///  ')).toBe(
      'https://portfolio-react.layero.app',
    );
  });

  /**
   * Проверяет, что HTTP тоже принимается.
   */
  it('accepts http URLs', () => {
    expect(normalizeSiteUrl('http://localhost:3000/')).toBe('http://localhost:3000');
  });

  /**
   * Проверяет, что некорректная строка вызывает понятную ошибку.
   */
  it('throws for an invalid URL', () => {
    expect(() => normalizeSiteUrl('   ')).toThrow('Invalid site URL');
  });

  /**
   * Проверяет, что протокол кроме HTTP(S) отклоняется.
   */
  it('throws for a non-http protocol', () => {
    expect(() => normalizeSiteUrl('file:///tmp/portfolio')).toThrow(
      'Site URL must use http or https',
    );
  });
});

/**
 * Тесты функции resolveSiteUrl.
 */
describe('resolveSiteUrl', () => {
  /**
   * Проверяет подстановку домена по умолчанию для пустого или отсутствующего значения.
   */
  it('falls back to DEFAULT_SITE_URL', () => {
    expect(resolveSiteUrl()).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl('')).toBe(DEFAULT_SITE_URL);
  });

  /**
   * Проверяет, что переданное значение нормализуется.
   */
  it('normalizes a provided value', () => {
    expect(resolveSiteUrl('https://staging.example.test/')).toBe('https://staging.example.test');
  });
});

/**
 * Тесты функции getSiteUrlFromEnv.
 */
describe('getSiteUrlFromEnv', () => {
  /**
   * Проверяет работу без объекта окружения и с пустым окружением.
   */
  it('uses the default when env is missing or has no VITE_SITE_URL', () => {
    expect(getSiteUrlFromEnv()).toBe(DEFAULT_SITE_URL);
    expect(getSiteUrlFromEnv({})).toBe(DEFAULT_SITE_URL);
  });

  /**
   * Проверяет чтение и нормализацию VITE_SITE_URL из окружения.
   */
  it('reads and normalizes VITE_SITE_URL from env', () => {
    expect(getSiteUrlFromEnv({ VITE_SITE_URL: 'https://preview.example.test/' })).toBe(
      'https://preview.example.test',
    );
  });
});
