import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/pages/Projects/UI/index.ts`.
 * Проверяет, что подкомпоненты страницы проектов экспортированы.
 */
describe('Projects UI index exports', () => {
  /**
   * Проверяет, что Project и ProjectsSlider экспортированы как named exports.
   */
  it('exports Project and ProjectsSlider as named exports', async () => {
    const mod = await import('./index');

    expect(mod.Project).toBeDefined();
    expect(mod.ProjectsSlider).toBeDefined();
  });
});
