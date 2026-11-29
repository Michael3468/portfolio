import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Статический сервер для e2e-тестов production-сборки.
 *
 * В отличие от `vite preview`, он не подменяет неизвестные маршруты на
 * `index.html`: все известные страницы должны быть заранее сгенерированы
 * плагином `vite-plugins/seo.ts`. Если файла нет, сервер отдаёт `404.html`
 * с кодом 404. Именно так проверяется, что `/project/:id` работает на
 * обычном статическом хостинге без SPA-fallback.
 *
 * Запуск: `node scripts/serve-static.mjs [root] [port]`.
 */

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rootArg = process.argv[2] ?? 'dist';
const portArg = process.argv[3] ?? process.env.PORT ?? '4174';

const root = path.resolve(projectRoot, rootArg);
const port = Number(portArg);

if (!existsSync(root) || !statSync(root).isDirectory()) {
  throw new Error(`Static root does not exist: ${root}`);
}

if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  throw new Error(`Invalid port: ${portArg}`);
}

/** MIME-типы для файлов production-сборки. */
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
 * @param filePath - Абсолютный путь к файлу.
 * @returns `true`, если путь безопасен.
 */
const isInsideRoot = (filePath) => filePath === root || filePath.startsWith(`${root}${path.sep}`);

/**
 * Возвращает существующий файл для URL: сам файл или `index.html` каталога.
 *
 * @param pathname - Путь из URL.
 * @returns Абсолютный путь к файлу или `null`, если файла нет.
 */
const resolveFile = (pathname) => {
  let filePath = path.resolve(root, `.${pathname}`);

  if (!isInsideRoot(filePath)) {
    return null;
  }

  if (existsSync(filePath) && statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  return existsSync(filePath) && statSync(filePath).isFile() ? filePath : null;
};

/**
 * Отправляет файл с корректным Content-Type.
 *
 * @param response - HTTP-ответ.
 * @param filePath - Абсолютный путь к файлу.
 * @param statusCode - HTTP-статус.
 * @param method - HTTP-метод запроса.
 */
const sendFile = (response, filePath, statusCode, method) => {
  const type = MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';

  response.writeHead(statusCode, {
    'Content-Type': type,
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
 * @param response - HTTP-ответ.
 * @param method - HTTP-метод запроса.
 */
const sendNotFound = (response, method) => {
  const notFoundPage = path.join(root, '404.html');

  if (existsSync(notFoundPage)) {
    sendFile(response, notFoundPage, 404, method);
    return;
  }

  response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end('Not Found');
};

const server = createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end('Method Not Allowed');
    return;
  }

  const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  const filePath = resolveFile(pathname);

  if (!filePath) {
    sendNotFound(response, request.method);
    return;
  }

  sendFile(response, filePath, 200, request.method);
});

server.listen(port, () => {
  console.log(`Static server: http://localhost:${port} (root: ${root})`);
});
