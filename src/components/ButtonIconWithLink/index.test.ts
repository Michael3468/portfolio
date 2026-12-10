import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/components/ButtonIconWithLink/index.ts`.
 * Проверяет, что кнопка с иконкой и её пропсы экспортированы.
 */
describe('ButtonIconWithLink index exports', () => {
  /**
   * Проверяет, что ButtonIconWithLink экспортирован как named export.
   */
  it('exports ButtonIconWithLink as a named export', async () => {
    const mod = await import('./index');

    expect(mod.ButtonIconWithLink).toBeDefined();
  });
});
