import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/components/SkillBackground/index.ts`.
 * Проверяет, что фон с иконками навыков экспортирован.
 */
describe('SkillBackground index exports', () => {
  /**
   * Проверяет, что SkillBackground экспортирован как named export.
   */
  it('exports SkillBackground as a named export', async () => {
    const mod = await import('./index');

    expect(mod.SkillBackground).toBeDefined();
  });
});
