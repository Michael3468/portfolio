import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/components/Header/index.ts`.
 * Проверяет, что компонент шапки экспортирован.
 */
describe('Header index exports', () => {
  /**
   * Проверяет, что Header экспортирован как named export.
   */
  it('exports Header as a named export', async () => {
    const mod = await import('./index');

    expect(mod.Header).toBeDefined();
  });
});
