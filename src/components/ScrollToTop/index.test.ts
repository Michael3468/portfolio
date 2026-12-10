import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/components/ScrollToTop/index.ts`.
 * Проверяет, что компонент прокрутки экспортирован.
 */
describe('ScrollToTop index exports', () => {
  /**
   * Проверяет, что ScrollToTop экспортирован как named export.
   */
  it('exports ScrollToTop as a named export', async () => {
    const mod = await import('./index');

    expect(mod.ScrollToTop).toBeDefined();
  });
});
