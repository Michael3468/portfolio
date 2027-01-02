import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  createStaticServer,
  isInsideRoot,
  readStaticHeaders,
  resolveFile,
} from './serve-static.mjs';

/** Содержимое файла вне корня: не должно «утечь» при path traversal. */
const SECRET = 'TOP SECRET';

let baseDir;
let root;
let outsideDir;
let server;
let serverPort;
let plainServer;
let plainPort;
let headersServer;
let headersPort;
let headersRoot;

/**
 * Выполняет HTTP-запрос к тестовому серверу, сохраняя путь в неизменном виде.
 * В отличие от `fetch`, не нормализует `..` и URL-encoded сегменты, поэтому
 * подходит для проверки path traversal на уровне HTTP.
 *
 * @param rawPath - Путь запроса.
 * @param method - HTTP-метод.
 * @param port - Порт сервера (по умолчанию — основной тестовый сервер).
 * @returns Статус, заголовки и тело ответа.
 */
const httpRequest = (rawPath, method = 'GET', port = serverPort) =>
  new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: rawPath, method }, (res) => {
      const chunks = [];

      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () =>
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8'),
        }),
      );
    });

    req.on('error', reject);
    req.end();
  });

beforeAll(async () => {
  baseDir = mkdtempSync(path.join(tmpdir(), 'serve-static-'));
  root = path.join(baseDir, 'root');
  outsideDir = path.join(baseDir, 'root-evil');

  mkdirSync(path.join(root, 'assets'), { recursive: true });
  mkdirSync(path.join(root, 'about'), { recursive: true });
  mkdirSync(outsideDir, { recursive: true });

  writeFileSync(path.join(root, 'index.html'), '<!doctype html><title>home</title>');
  writeFileSync(path.join(root, '404.html'), '<!doctype html><title>404</title>');
  writeFileSync(path.join(root, 'assets', 'app.js'), 'console.log("app");');
  writeFileSync(path.join(root, 'about', 'index.html'), '<!doctype html><title>about</title>');
  writeFileSync(path.join(outsideDir, 'secret.txt'), SECRET);

  server = createStaticServer(root);
  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  serverPort = server.address().port;

  // Отдельный корень без 404.html — для ветки текстового ответа sendNotFound.
  const plainRoot = path.join(baseDir, 'plain');
  mkdirSync(plainRoot, { recursive: true });
  writeFileSync(path.join(plainRoot, 'index.html'), 'plain');
  plainServer = createStaticServer(plainRoot);
  await new Promise((resolve) => {
    plainServer.listen(0, '127.0.0.1', resolve);
  });
  plainPort = plainServer.address().port;

  // Корень с `_headers` — проверяем, что security-заголовки уходят в ответах.
  headersRoot = path.join(baseDir, 'with-headers');
  mkdirSync(headersRoot, { recursive: true });
  writeFileSync(path.join(headersRoot, 'index.html'), '<!doctype html><title>headers</title>');
  writeFileSync(
    path.join(headersRoot, '_headers'),
    [
      '/*',
      "  Content-Security-Policy: default-src 'self'; style-src 'self'",
      '  X-Frame-Options: DENY',
      '',
      '# комментарий игнорируется',
      '/assets/*',
      '  Cache-Control: max-age=31536000',
      '',
    ].join('\n'),
  );
  headersServer = createStaticServer(headersRoot);
  await new Promise((resolve) => {
    headersServer.listen(0, '127.0.0.1', resolve);
  });
  headersPort = headersServer.address().port;
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  await new Promise((resolve) => plainServer.close(resolve));
  await new Promise((resolve) => headersServer.close(resolve));
  rmSync(baseDir, { recursive: true, force: true });
});

describe('isInsideRoot', () => {
  it('возвращает true для файла внутри корня', () => {
    expect(isInsideRoot(path.join(root, 'index.html'), root)).toBe(true);
  });

  it('возвращает true для самого корня', () => {
    expect(isInsideRoot(root, root)).toBe(true);
  });

  it('возвращает false при выходе за корень через ".."', () => {
    expect(isInsideRoot(path.resolve(root, '..', 'secret.txt'), root)).toBe(false);
  });

  it('возвращает false для соседней директории с общим префиксом', () => {
    // `root-evil` начинается с имени корня, но корнем не является.
    expect(isInsideRoot(path.join(outsideDir, 'secret.txt'), root)).toBe(false);
  });

  it('возвращает false для абсолютного пути вне корня', () => {
    expect(isInsideRoot('/etc/passwd', root)).toBe(false);
  });
});

describe('resolveFile', () => {
  it('возвращает путь существующего файла', () => {
    expect(resolveFile(root, '/index.html')).toBe(path.join(root, 'index.html'));
  });

  it('подставляет index.html для каталога', () => {
    expect(resolveFile(root, '/about')).toBe(path.join(root, 'about', 'index.html'));
  });

  it('возвращает null для несуществующего файла', () => {
    expect(resolveFile(root, '/missing.txt')).toBeNull();
  });

  it('возвращает null при попытке выйти за пределы корня', () => {
    expect(resolveFile(root, '/../root-evil/secret.txt')).toBeNull();
  });
});

describe('HTTP GET', () => {
  it('отдаёт 200 с телом, Content-Type и Content-Length для существующего файла', async () => {
    const response = await httpRequest('/index.html');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('text/html; charset=utf-8');
    expect(response.headers['content-length']).toBe(
      String(statSync(path.join(root, 'index.html')).size),
    );
    expect(response.body).toContain('home');
  });

  it('отдаёт index.html каталога', async () => {
    const response = await httpRequest('/about');

    expect(response.status).toBe(200);
    expect(response.body).toContain('about');
  });

  it('отдаёт правильный MIME-тип для JS', async () => {
    const response = await httpRequest('/assets/app.js');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('text/javascript; charset=utf-8');
    expect(response.body).toContain('app');
  });

  it('отдаёт 404 с телом 404.html для несуществующего файла', async () => {
    const response = await httpRequest('/missing.txt');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toBe('text/html; charset=utf-8');
    expect(response.body).toContain('404');
  });
});

describe('HTTP HEAD', () => {
  it('для существующего файла возвращает 200 и заголовки без тела', async () => {
    const response = await httpRequest('/index.html', 'HEAD');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('text/html; charset=utf-8');
    expect(response.headers['content-length']).toBe(
      String(statSync(path.join(root, 'index.html')).size),
    );
    expect(response.body).toBe('');
  });

  it('ведёт себя консистентно с GET по заголовкам', async () => {
    const [getResponse, headResponse] = await Promise.all([
      httpRequest('/index.html', 'GET'),
      httpRequest('/index.html', 'HEAD'),
    ]);

    expect(headResponse.status).toBe(getResponse.status);
    expect(headResponse.headers['content-type']).toBe(getResponse.headers['content-type']);
    expect(headResponse.headers['content-length']).toBe(getResponse.headers['content-length']);
    expect(headResponse.headers['cache-control']).toBe(getResponse.headers['cache-control']);
    expect(headResponse.headers['x-content-type-options']).toBe(
      getResponse.headers['x-content-type-options'],
    );
    expect(headResponse.body).toBe('');
  });

  it('для несуществующего файла возвращает 404 без тела', async () => {
    const response = await httpRequest('/missing.txt', 'HEAD');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toBe('text/html; charset=utf-8');
    expect(response.body).toBe('');
  });
});

describe('HTTP path traversal', () => {
  it('не отдаёт файл за пределами корня через ".."', async () => {
    const response = await httpRequest('/../root-evil/secret.txt');

    expect(response.status).toBe(404);
    expect(response.body).not.toContain(SECRET);
  });

  it('не отдаёт файл за пределами корня через URL-encoded ".."', async () => {
    const response = await httpRequest('/%2e%2e%2froot-evil%2fsecret.txt');

    expect(response.status).toBe(404);
    expect(response.body).not.toContain(SECRET);
  });

  it('не отдаёт файл за пределами корня через URL-encoded обратный слэш', async () => {
    // `%2e%2e%5c` — это `..\`: на Windows-подобных ФС такой обход разделяет
    // сегменты обратным слэшем, поэтому проверяем и его.
    const response = await httpRequest('/%2e%2e%5croot-evil%5csecret.txt');

    expect(response.status).toBe(404);
    expect(response.body).not.toContain(SECRET);
  });

  it('не отдаёт файл за пределами корня через декодированный "..\\" в resolveFile', () => {
    // resolveFile получает уже декодированный путь: проверяем и вариант с обратным слэшем.
    expect(resolveFile(root, '/..\\root-evil\\secret.txt')).toBeNull();
  });
});

describe('HTTP прочее', () => {
  it('возвращает 405 с Allow для неподдерживаемого метода', async () => {
    const response = await httpRequest('/index.html', 'POST');

    expect(response.status).toBe(405);
    expect(response.headers.allow).toBe('GET, HEAD');
    expect(response.body).toBe('Method Not Allowed');
  });

  it('возвращает 400 на битый percent-кодинг и остаётся рабочим', async () => {
    const badResponse = await httpRequest('/%E0%A4%A');

    expect(badResponse.status).toBe(400);
    expect(badResponse.headers['content-type']).toBe('text/plain; charset=utf-8');
    expect(badResponse.body).toBe('Bad Request');

    const okResponse = await httpRequest('/index.html');

    expect(okResponse.status).toBe(200);
    expect(okResponse.body).toContain('home');
  });

  it('отдаёт текстовый 404, если 404.html отсутствует', async () => {
    const response = await httpRequest('/missing.txt', 'GET', plainPort);

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toBe('text/plain; charset=utf-8');
    expect(response.body).toBe('Not Found');
  });

  it('для отсутствующего 404.html в HEAD возвращает 404 без тела', async () => {
    const response = await httpRequest('/missing.txt', 'HEAD', plainPort);

    expect(response.status).toBe(404);
    expect(response.body).toBe('');
  });
});

describe('readStaticHeaders и заголовки из _headers', () => {
  it('читает только заголовки правила /* и игнорирует остальные правила и комментарии', () => {
    expect(readStaticHeaders(headersRoot)).toEqual([
      ['Content-Security-Policy', "default-src 'self'; style-src 'self'"],
      ['X-Frame-Options', 'DENY'],
    ]);
  });

  it('возвращает пустой список, если файла _headers нет', () => {
    expect(readStaticHeaders(root)).toEqual([]);
  });

  it('отдаёт заголовки из _headers с каждым ответом, включая 404', async () => {
    const okResponse = await httpRequest('/index.html', 'GET', headersPort);

    expect(okResponse.status).toBe(200);
    expect(okResponse.headers['content-security-policy']).toBe(
      "default-src 'self'; style-src 'self'",
    );
    expect(okResponse.headers['x-frame-options']).toBe('DENY');
    // Правило `/assets/*` не должно применяться ко всем путям.
    expect(okResponse.headers['cache-control']).toBe('no-cache');

    const notFoundResponse = await httpRequest('/missing.txt', 'GET', headersPort);

    expect(notFoundResponse.status).toBe(404);
    expect(notFoundResponse.headers['content-security-policy']).toBe(
      "default-src 'self'; style-src 'self'",
    );
  });
});
