import { describe, expect, it } from 'vitest';

import { isSafeHttpUrl } from './url';

/**
 * Тесты проверки безопасных http(s)-URL.
 * Разрешены только абсолютные адреса с протоколом `http:`/`https:` без логина и пароля.
 */
describe('isSafeHttpUrl', () => {
  /**
   * Проверяет, что корректные абсолютные http(s)-адреса принимаются.
   */
  it('accepts absolute http and https URLs', () => {
    expect(isSafeHttpUrl('https://github.com/Michael3468/bank-modern')).toBe(true);
    expect(isSafeHttpUrl('http://example.com/path?query=1#hash')).toBe(true);
  });

  /**
   * Проверяет, что опасные схемы (`javascript:`, `data:`, `file:`) отклоняются.
   */
  it('rejects non-http schemes', () => {
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttpUrl('file:///etc/passwd')).toBe(false);
    expect(isSafeHttpUrl('mailto:someone@example.com')).toBe(false);
  });

  /**
   * Проверяет, что относительные и пустые строки отклоняются.
   */
  it('rejects relative and empty values', () => {
    expect(isSafeHttpUrl('')).toBe(false);
    expect(isSafeHttpUrl('/projects/15')).toBe(false);
    expect(isSafeHttpUrl('github.com/example')).toBe(false);
  });

  /**
   * Проверяет, что адреса с логином или паролем отклоняются.
   */
  it('rejects URLs with credentials', () => {
    expect(isSafeHttpUrl('https://user@example.com')).toBe(false);
    expect(isSafeHttpUrl('https://user:password@example.com')).toBe(false);
  });

  /**
   * Проверяет, что пробелы, переводы строк и управляющие символы отклоняются.
   */
  it('rejects whitespace and control characters', () => {
    expect(isSafeHttpUrl('https://example.com/path with space')).toBe(false);
    expect(isSafeHttpUrl('https://example.com/\n')).toBe(false);
    expect(isSafeHttpUrl('https://example.com/\u0000')).toBe(false);
    expect(isSafeHttpUrl('https://example.com/\u007f')).toBe(false);
  });

  /**
   * Проверяет, что синтаксически некорректный URL не бросает исключение, а возвращает `false`.
   */
  it('rejects malformed URLs without throwing', () => {
    expect(isSafeHttpUrl('https://')).toBe(false);
    expect(isSafeHttpUrl('https://[invalid')).toBe(false);
  });
});
