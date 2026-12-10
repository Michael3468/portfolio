import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/components/Animations/AnimationScale3d/index.ts`.
 * Проверяет, что анимация букв экспортирована.
 */
describe('AnimationScale3d index exports', () => {
  /**
   * Проверяет, что AnimationScale3d экспортирован как named export.
   */
  it('exports AnimationScale3d as a named export', async () => {
    const mod = await import('./index');

    expect(mod.AnimationScale3d).toBeDefined();
  });
});
