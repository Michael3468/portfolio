import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * @typedef {import('node:http').IncomingMessage} IncomingMessage
 * @typedef {import('node:http').ServerResponse} ServerResponse
 * @typedef {import('node:http').Server} StaticServer
 */

/**
 * Статический сервер для e2e-тестов production-сборки.
 *
 * В отличие от `vite preview`, он не подменяет неизвестные маршруты на
 * `index.html`: все известные страницы должны быть заранее сгенерированы
 * плагином `vite-plugins/seo.ts`. Если файла нет, сервер отдаёт `404.html`
 * с кодом 404. Именно так проверяется, что `/project/:id` работает на
 * обычном статическом хостинге без SPA-fallback.
 *
 * Запуск: `node scripts/serve-static.mjs [root] [port] [host]`.
 * По умолчанию сервер слушает только loopback (`127.0.0.1`).
 *
 * Логика вынесена в экспортируемые функции (`isInsideRoot`, `resolveFile`,
 * `createRequestHandler`, `createStaticServer`), чтобы её можно было покрыть
 * юнит-тестами без запуска реального прослушивания порта.
 */

/**
 * MIME-типы для файлов production-сборки.
 *
 * @type {Record<string, string>}
 */
const MIME_TYPES = {
  '.avif': 'image/avif',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
};

/**
 * Проверяет, что итоговый путь остаётся внутри корня сервера.
 *
 * @param {string} filePath - Абсолютный путь к файлу.
 * @param {string} root - Абсолютный путь к корневой директории сервера.
 * @returns {boolean} `true`, если путь безопасен (совпадает с корнем или лежит внутри него).
 */
export const isInsideRoot = (filePath, root) =>
  filePath === root || filePath.startsWith(`${root}${path.sep}`);

/**
 * Читает security-заголовки из `_headers` (формат Netlify/Cloudflare Pages).
 *
 * Из файла берётся только правило `/*`, действующее на все пути: строка `/*`
 * без отступа, под ней — строки `Name: value` с отступом. Пустые строки
 * и комментарии (`#`) пропускаются. Без `_headers` возвращается пустой список.
 *
 * @param {string} root - Абсолютный путь к корневой директории сервера.
 * @returns {[string, string][]} Пары `[имя, значение]` заголовков, применяемых к каждому ответу.
 */
export const readStaticHeaders = (root) => {
  const headersFile = path.join(root, '_headers');

  if (!existsSync(headersFile)) {
    return [];
  }

  /** @type {[string, string][]} */
  const headers = [];
  let matchesAllPaths = false;

  for (const line of readFileSync(headersFile, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();

    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }

    if (!/^\s/.test(line)) {
      matchesAllPaths = trimmed === '/*';
      continue;
    }

    if (!matchesAllPaths) {
      continue;
    }

    const separator = line.indexOf(':');

    if (separator === -1) {
      continue;
    }

    headers.push([line.slice(0, separator).trim(), line.slice(separator + 1).trim()]);
  }

  return headers;
};

/**
 * Возвращает существующий файл для URL: сам файл или `index.html` каталога.
 *
 * @param {string} root - Абсолютный путь к корневой директории сервера.
 * @param {string} pathname - Путь из URL (уже декодированный).
 * @returns {string | null} Абсолютный путь к файлу или `null`, если файла нет или путь вне корня.
 */
export const resolveFile = (root, pathname) => {
  let filePath = path.resolve(root, `.${pathname}`);

  if (!isInsideRoot(filePath, root)) {
    return null;
  }

  if (existsSync(filePath) && statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  return existsSync(filePath) && statSync(filePath).isFile() ? filePath : null;
};

/**
 * Отправляет файл с корректными Content-Type и Content-Length.
 *
 * Размер файла нужен и для `GET`, и для `HEAD`: так `HEAD` отдаёт те же
 * заголовки, что и `GET`, но без тела, и клиент узнаёт размер до загрузки.
 *
 * @param {ServerResponse} response - HTTP-ответ.
 * @param {string} filePath - Абсолютный путь к файлу.
 * @param {number} statusCode - HTTP-статус.
 * @param {string} method - HTTP-метод запроса (`HEAD` — без тела).
 * @param {[string, string][]} [extraHeaders] - Заголовки из `_headers`, добавляемые к ответу.
 * @returns {void}
 */
const sendFile = (response, filePath, statusCode, method, extraHeaders = []) => {
  const type = MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
  const { size } = statSync(filePath);

  response.writeHead(statusCode, {
    ...Object.fromEntries(extraHeaders),
    'Content-Type': type,
    'Content-Length': size,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  });

  if (method === 'HEAD') {
    response.end();
    return;
  }

  createReadStream(filePath).pipe(response);
};

/**
 * Отправляет `404.html` с кодом 404; если файла нет — короткий текстовый ответ.
 *
 * @param {ServerResponse} response - HTTP-ответ.
 * @param {string} method - HTTP-метод запроса.
 * @param {string} root - Абсолютный путь к корневой директории сервера.
 * @param {[string, string][]} [extraHeaders] - Заголовки из `_headers`, добавляемые к ответу.
 * @returns {void}
 */
const sendNotFound = (response, method, root, extraHeaders = []) => {
  const notFoundPage = path.join(root, '404.html');

  if (existsSync(notFoundPage)) {
    sendFile(response, notFoundPage, 404, method, extraHeaders);
    return;
  }

  response.writeHead(404, {
    ...Object.fromEntries(extraHeaders),
    'Content-Type': 'text/plain; charset=utf-8',
  });
  response.end('Not Found');
};

/**
 * Создаёт обработчик HTTP-запросов для статического сервера.
 *
 * Заголовки из `_headers` (если файл есть в корне) применяются к каждому
 * ответу — так e2e-тесты видят ту же CSP, что и на хостинге.
 *
 * @param {string} root - Абсолютный путь к корневой директории сервера.
 * @returns {(request: IncomingMessage, response: ServerResponse) => void} Функция-обработчик `(request, response)` для `node:http`.
 */
export const createRequestHandler = (root) => {
  const extraHeaders = readStaticHeaders(root);

  return (request, response) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' });
      response.end('Method Not Allowed');
      return;
    }

    let pathname;

    try {
      pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    } catch {
      // Битый percent-кодинг (например, `/%E0%A4%A`) даёт URIError: отвечаем 400,
      // а не роняем процесс сервера.
      response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Bad Request');
      return;
    }

    const filePath = resolveFile(root, pathname);

    if (!filePath) {
      sendNotFound(response, request.method, root, extraHeaders);
      return;
    }

    sendFile(response, filePath, 200, request.method, extraHeaders);
  };
};

/**
 * Создаёт статический HTTP-сервер, не запуская прослушивание порта.
 *
 * @param {string} root - Абсолютный путь к корневой директории сервера.
 * @returns {StaticServer} Экземпляр `http.Server` с обработчиком статики.
 */
export const createStaticServer = (root) => createServer(createRequestHandler(root));

/**
 * Запускает статический сервер с параметрами из командной строки.
 *
 * @returns {void}
 */
const startFromCli = () => {
  const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const rootArg = process.argv[2] ?? 'dist';
  const portArg = process.argv[3] ?? process.env.PORT ?? '4174';
  // Хост можно переопределить только явно: аргументом или переменной окружения.
  const host = process.argv[4] ?? process.env.HOST ?? '127.0.0.1';

  const root = path.resolve(projectRoot, rootArg);
  const port = Number(portArg);

  if (!existsSync(root) || !statSync(root).isDirectory()) {
    throw new Error(`Static root does not exist: ${root}`);
  }

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid port: ${portArg}`);
  }

  const server = createStaticServer(root);

  server.listen(port, host, () => {
    console.log(`Static server: http://${host}:${port} (root: ${root})`);
  });
};

// Сервер стартует только при прямом запуске скрипта, а не при импорте в тестах.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startFromCli();
}
