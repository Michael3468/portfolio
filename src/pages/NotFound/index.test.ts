import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/pages/NotFound/index.ts`.
 * Проверяет, что страница 404 экспортирована.
 */
describe('NotFound page index exports', () => {
  /**
   * Проверяет, что NotFound экспортирован как named export.
   */
  it('exports NotFound as a named export', async () => {
    const mod = await import('./index');

    expect(mod.NotFound).toBeDefined();
  });
});
