import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/pages/Project/index.ts`.
 * Проверяет, что компонент Project экспортирован.
 */
describe('Project page index exports', () => {
  /**
   * Проверяет, что Project экспортирован как named export.
   */
  it('exports Project as a named export', async () => {
    const mod = await import('./index');

    expect(mod.Project).toBeDefined();
  });
});
