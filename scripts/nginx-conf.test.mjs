import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '..');
const indexHtml = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const nginxConfig = readFileSync(path.join(ROOT, 'deploy/nginx.conf.example'), 'utf8');

/**
 * Вычисляет CSP-хеш SHA-256 в base64 для inline-скрипта.
 *
 * @param {string} content - Текст между открывающим и закрывающим тегами script.
 * @returns {string} Значение в формате `sha256-<base64>` для директивы script-src.
 */
const getScriptHash = (content) =>
  `sha256-${createHash('sha256').update(content, 'utf8').digest('base64')}`;

describe('deploy/nginx.conf.example', () => {
  it('содержит CSP с актуальным хешем inline-скрипта темы из index.html', () => {
    const [, themeScript = ''] = indexHtml.match(/<script>([\s\S]*?)<\/script>/) ?? [];

    expect(themeScript).not.toBe('');
    expect(nginxConfig).toContain(`'${getScriptHash(themeScript)}'`);
    expect(nginxConfig).toContain("style-src 'self' 'unsafe-inline' https://fonts.googleapis.com");
    expect(nginxConfig).toContain("font-src 'self' https://fonts.gstatic.com");
  });

  it('задаёт security-заголовки и gzip-сжатие', () => {
    for (const header of [
      'Content-Security-Policy',
      'X-Content-Type-Options',
      'X-Frame-Options',
      'Referrer-Policy',
      'Strict-Transport-Security',
    ]) {
      expect(nginxConfig).toMatch(new RegExp(`add_header ${header} `));
    }

    expect(nginxConfig).toMatch(/\bgzip on;/);
    expect(nginxConfig).toMatch(/\bgzip_types\b/);
  });
});
