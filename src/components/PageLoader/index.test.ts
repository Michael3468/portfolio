import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/components/PageLoader/index.ts`.
 * Проверяет, что индикатор загрузки экспортирован.
 */
describe('PageLoader index exports', () => {
  /**
   * Проверяет, что PageLoader экспортирован как named export.
   */
  it('exports PageLoader as a named export', async () => {
    const mod = await import('./index');

    expect(mod.PageLoader).toBeDefined();
  });
});
