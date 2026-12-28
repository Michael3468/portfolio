import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/pages/Projects/index.ts`.
 * Проверяет, что страница и её подкомпоненты экспортированы.
 */
describe('Projects page index exports', () => {
  /**
   * Проверяет, что Project, Projects и ProjectsSlider экспортированы.
   */
  it('exports Project, Projects and ProjectsSlider', async () => {
    const mod = await import('./index');

    expect(mod.Project).toBeDefined();
    expect(mod.Projects).toBeDefined();
    expect(mod.ProjectsSlider).toBeDefined();
  });
});
