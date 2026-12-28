/** Продовый домен сайта по умолчанию (хостинг на Vercel). */
export const DEFAULT_SITE_URL = 'https://portfolio-react.layero.app';

/**
 * Проверяет, что в строке нет пробелов, переводов строк, табуляции и других
 * управляющих символов (включая C1-диапазон).
 *
 * @param value - Проверяемая строка.
 * @returns `true`, если найден хотя бы один запрещённый символ.
 */
const hasForbiddenChars = (value: string): boolean => {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);

    if (code <= 0x20 || (code >= 0x7f && code <= 0x9f) || /\s/.test(value[index])) {
      return true;
    }
  }

  return false;
};

/**
 * Удаляет завершающие слэши из пути URL.
 *
 * @param pathname - Путь URL, начинающийся со слэша.
 * @returns Путь без завершающих слэшей (для корня — пустая строка).
 */
const trimTrailingSlashes = (pathname: string): string => {
  let end = pathname.length;

  while (end > 0 && pathname[end - 1] === '/') {
    end -= 1;
  }

  return pathname.slice(0, end);
};

/** Переменные окружения Vite, влияющие на адрес сайта. */
export interface SiteUrlEnv {
  readonly VITE_SITE_URL?: string;
}

/**
 * Нормализует базовый адрес сайта: обрезает пробелы по краям, проверяет,
 * что это корректный HTTP(S)-URL без управляющих символов, пробелов,
 * учётных данных (`username`/`password`), query (`search`) и якоря (`hash`),
 * и возвращает канонический адрес без завершающего слэша.
 *
 * @param value - Исходное значение адреса сайта.
 * @returns Канонический адрес (`origin + pathname`) без завершающего слэша.
 * @throws {Error} Если значение содержит запрещённые символы, не является
 * корректным HTTP(S)-URL, содержит учётные данные, query или hash.
 */
export const normalizeSiteUrl = (value: string): string => {
  const trimmed = value.trim();

  if (hasForbiddenChars(trimmed)) {
    throw new Error(`Site URL must not contain whitespace or control characters: "${value}"`);
  }

  let parsed: URL;

  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid site URL: "${value}"`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Site URL must use http or https: "${value}"`);
  }

  if (parsed.username || parsed.password) {
    throw new Error(`Site URL must not contain credentials: "${value}"`);
  }

  if (parsed.search || parsed.hash) {
    throw new Error(`Site URL must not contain query or hash: "${value}"`);
  }

  const pathname = trimTrailingSlashes(parsed.pathname);

  return `${parsed.origin}${pathname}`;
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
