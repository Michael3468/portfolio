import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/components/Animations/AnimationTyping/index.ts`.
 * Проверяет, что анимация «печатной машинки» экспортирована.
 */
describe('AnimationTyping index exports', () => {
  /**
   * Проверяет, что AnimationTyping экспортирован как named export.
   */
  it('exports AnimationTyping as a named export', async () => {
    const mod = await import('./index');

    expect(mod.AnimationTyping).toBeDefined();
  });
});
