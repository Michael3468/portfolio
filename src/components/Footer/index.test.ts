import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/components/Footer/index.ts`.
 * Проверяет, что компонент подвала экспортирован.
 */
describe('Footer index exports', () => {
  /**
   * Проверяет, что Footer экспортирован как named export.
   */
  it('exports Footer as a named export', async () => {
    const mod = await import('./index');

    expect(mod.Footer).toBeDefined();
  });
});
