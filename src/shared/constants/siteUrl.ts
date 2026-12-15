/** Продовый домен сайта по умолчанию (хостинг на Vercel). */
export const DEFAULT_SITE_URL = 'https://portfolio-react.layero.app';

/** Переменные окружения Vite, влияющие на адрес сайта. */
export interface SiteUrlEnv {
  readonly VITE_SITE_URL?: string;
}

/**
 * Нормализует базовый адрес сайта: обрезает пробелы и завершающие слэши,
 * проверяет, что это корректный HTTP(S)-URL.
 *
 * @param value - Исходное значение адреса сайта.
 * @returns Нормализованный адрес без завершающего слэша.
 * @throws {Error} Если значение не является корректным HTTP(S)-URL.
 */
export const normalizeSiteUrl = (value: string): string => {
  let normalized = value.trim();
  while (normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }

  let parsed: URL;

  try {
    parsed = new URL(normalized);
  } catch {
    throw new Error(`Invalid site URL: "${value}"`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Site URL must use http or https: "${value}"`);
  }

  return normalized;
};

/**
 * Возвращает нормализованный адрес сайта, подставляя домен по умолчанию,
 * если переменная окружения не задана или пуста.
 *
 * @param value - Значение `VITE_SITE_URL` (может отсутствовать).
 * @returns Нормализованный адрес сайта.
 */
export const resolveSiteUrl = (value?: string): string =>
  normalizeSiteUrl(value || DEFAULT_SITE_URL);

/**
 * Достаёт адрес сайта из окружения Vite. В Node-окружении (сборка плагинов,
 * e2e-тесты) `import.meta.env` может отсутствовать — тогда используется
 * домен по умолчанию или значение, переданное явно.
 *
 * @param env - Объект окружения Vite или `undefined`.
 * @returns Нормализованный адрес сайта.
 */
export const getSiteUrlFromEnv = (env?: SiteUrlEnv): string => resolveSiteUrl(env?.VITE_SITE_URL);
