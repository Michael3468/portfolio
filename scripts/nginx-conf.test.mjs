import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '..');
const indexHtml = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const nginxConfig = readFileSync(path.join(ROOT, 'deploy/nginx.conf.example'), 'utf8');
/** @type {{ headers: { source: string, headers: { key: string, value: string }[] }[] }} */
const vercelConfig = JSON.parse(readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));

/**
 * Вычисляет CSP-хеш SHA-256 в base64 для inline-скрипта.
 *
 * @param {string} content - Текст между открывающим и закрывающим тегами script.
 * @returns {string} Значение в формате `sha256-<base64>` для директивы script-src.
 */
const getScriptHash = (content) =>
  `sha256-${createHash('sha256').update(content, 'utf8').digest('base64')}`;

const [, themeScript = ''] = indexHtml.match(/<script>([\s\S]*?)<\/script>/) ?? [];
const scriptHash = getScriptHash(themeScript);

/**
 * Достаёт значение security-заголовка из конфигурации Nginx.
 *
 * @param {string} name - Имя заголовка.
 * @returns {string} Значение из директивы `add_header`.
 */
const getNginxHeader = (name) => {
  const match = nginxConfig.match(new RegExp(`add_header ${name} "([^"]*)"`));
  return match?.[1] ?? '';
};

/**
 * Достаёт значение security-заголовка из `vercel.json`.
 *
 * @param {string} name - Имя заголовка.
 * @returns {string} Значение из блока `headers`.
 */
const getVercelHeader = (name) =>
  vercelConfig.headers[0].headers.find((header) => header.key === name)?.value ?? '';

const SECURITY_HEADERS = [
  'Content-Security-Policy',
  'X-Content-Type-Options',
  'X-Frame-Options',
  'Referrer-Policy',
  'Strict-Transport-Security',
  'Permissions-Policy',
  'Cross-Origin-Opener-Policy',
  'Cross-Origin-Resource-Policy',
];

describe('deploy/nginx.conf.example', () => {
  it('содержит CSP с актуальным хешем inline-скрипта темы из index.html', () => {
    expect(themeScript).not.toBe('');
    expect(nginxConfig).toContain(`'${scriptHash}'`);
    const csp = getNginxHeader('Content-Security-Policy');
    expect(csp).toContain("style-src 'self'");
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).toContain("font-src 'self'");
    expect(csp).toContain("connect-src 'none'");
    expect(csp).toContain("manifest-src 'self'");
    expect(csp).toContain("media-src 'none'");
    expect(csp).toContain("worker-src 'none'");
    expect(csp).toContain("frame-src 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain('fonts.googleapis.com');
    expect(csp).not.toContain('fonts.gstatic.com');
    expect(indexHtml).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/);
    expect(indexHtml).not.toMatch(/<link\b[^>]*rel=["']preconnect["']/i);
  });

  it('задаёт security-заголовки и gzip-сжатие', () => {
    for (const header of SECURITY_HEADERS) {
      expect(nginxConfig).toMatch(new RegExp(`add_header ${header} `));
    }

    expect(nginxConfig).toMatch(/\bgzip on;/);
    expect(nginxConfig).toMatch(/\bgzip_types\b/);
  });

  it('скрывает версию Nginx и перенаправляет HTTP на HTTPS', () => {
    expect(nginxConfig).toMatch(/^server_tokens off;$/m);
    expect(nginxConfig).toMatch(/listen 80;/);
    expect(nginxConfig).toMatch(/return 301 https:\/\/\$host\$request_uri;/);
    expect(nginxConfig).toMatch(/listen 443 ssl/);
  });
});

describe('vercel.json', () => {
  it('применяет те же security-заголовки ко всем путям', () => {
    expect(vercelConfig.headers).toHaveLength(1);
    expect(vercelConfig.headers[0].source).toBe('/(.*)');

    for (const header of SECURITY_HEADERS) {
      expect(getVercelHeader(header)).not.toBe('');
    }
  });

  it('совпадает с Nginx и содержит актуальный хеш inline-скрипта темы', () => {
    for (const header of SECURITY_HEADERS) {
      expect(getVercelHeader(header)).toBe(getNginxHeader(header));
    }
    expect(getVercelHeader('Content-Security-Policy')).toContain(`'${scriptHash}'`);
  });
});
