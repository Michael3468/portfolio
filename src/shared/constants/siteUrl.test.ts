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
   * Проверяет, что возвращается канонический адрес: регистр схемы и хоста,
   * удаление порта по умолчанию, сохранение пути без завершающего слэша.
   */
  it('returns a canonical URL', () => {
    expect(normalizeSiteUrl('HTTPS://Example.TEST:443/')).toBe('https://example.test');
    expect(normalizeSiteUrl('https://example.test/base///')).toBe('https://example.test/base');
    expect(normalizeSiteUrl('http://localhost:3000/about/')).toBe('http://localhost:3000/about');
  });

  /**
   * Проверяет, что некорректная строка вызывает понятную ошибку.
   */
  it('throws for an invalid URL', () => {
    expect(() => normalizeSiteUrl('   ')).toThrow('Invalid site URL');
    expect(() => normalizeSiteUrl('portfolio-react.layero.app')).toThrow('Invalid site URL');
  });

  /**
   * Проверяет, что протокол кроме HTTP(S) отклоняется.
   */
  it('throws for a non-http protocol', () => {
    expect(() => normalizeSiteUrl('file:///tmp/portfolio')).toThrow(
      'Site URL must use http or https',
    );
    expect(() => normalizeSiteUrl('javascript:alert(1)')).toThrow(
      'Site URL must use http or https',
    );
  });

  /**
   * Проверяет запрет пробелов и управляющих символов внутри адреса.
   */
  it('throws for whitespace and control characters', () => {
    expect(() => normalizeSiteUrl('https://example.test/\nsitemap.xml')).toThrow(
      'whitespace or control characters',
    );
    expect(() => normalizeSiteUrl('https://example.test\u0000')).toThrow(
      'whitespace or control characters',
    );
    expect(() => normalizeSiteUrl('https://example.test/a b')).toThrow(
      'whitespace or control characters',
    );
    expect(() => normalizeSiteUrl('https://example.test/a\tb')).toThrow(
      'whitespace or control characters',
    );
  });

  /**
   * Проверяет запрет C1-управляющих символов (0x7f–0x9f) и неразрывного пробела,
   * которые не отсекаются проверкой `code <= 0x20`.
   */
  it('throws for C1 control characters and non-breaking space', () => {
    expect(() => normalizeSiteUrl('https://example.test/a\u007fb')).toThrow(
      'whitespace or control characters',
    );
    expect(() => normalizeSiteUrl('https://example.test/a\u0085b')).toThrow(
      'whitespace or control characters',
    );
    expect(() => normalizeSiteUrl('https://example.test/a\u009fb')).toThrow(
      'whitespace or control characters',
    );
    expect(() => normalizeSiteUrl('https://example.test/a\u00a0b')).toThrow(
      'whitespace or control characters',
    );
  });

  /**
   * Проверяет запрет учётных данных в адресе.
   */
  it('throws for credentials', () => {
    expect(() => normalizeSiteUrl('https://user:pass@example.test')).toThrow(
      'must not contain credentials',
    );
    expect(() => normalizeSiteUrl('https://user@example.test')).toThrow(
      'must not contain credentials',
    );
  });

  /**
   * Проверяет запрет query-параметров и якоря.
   */
  it('throws for query and hash', () => {
    expect(() => normalizeSiteUrl('https://example.test/?a=1')).toThrow(
      'must not contain query or hash',
    );
    expect(() => normalizeSiteUrl('https://example.test/#top')).toThrow(
      'must not contain query or hash',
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
