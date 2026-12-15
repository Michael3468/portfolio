import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/components/index.ts`.
 * Проверяет, что все ожидаемые компоненты экспортированы.
 */
describe('components index exports', () => {
  /**
   * Проверяет, что модуль импортируется без ошибок и экспортирует все компоненты.
   */
  it('can import all components without errors', async () => {
    const mod = await import('./index');

    expect(mod).toBeDefined();
    expect(mod.AnimatedTitle).toBeDefined();
    expect(mod.AnimationScale3d).toBeDefined();
    expect(mod.AnimationTyping).toBeDefined();
    expect(mod.AppErrorBoundary).toBeDefined();
    expect(mod.ButtonIconWithLink).toBeDefined();
    expect(mod.ButtonToggleDarkMode).toBeDefined();
    expect(mod.Navbar).toBeDefined();
    expect(mod.Footer).toBeDefined();
    expect(mod.Header).toBeDefined();
    expect(mod.PageLoader).toBeDefined();
    expect(mod.ScrollToTop).toBeDefined();
    expect(mod.SkillBackground).toBeDefined();
  });
});
