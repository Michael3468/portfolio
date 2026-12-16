import { describe, expect, it } from 'vitest';

/**
 * Тесты barrel-файла `src/components/AppErrorBoundary/index.ts`.
 * Проверяет, что граница ошибок и её запасной интерфейс экспортированы.
 */
describe('AppErrorBoundary index exports', () => {
  /**
   * Проверяет, что AppErrorBoundary и ErrorFallback экспортированы
   * как named export.
   */
  it('exports AppErrorBoundary and ErrorFallback', async () => {
    const mod = await import('./index');

    expect(mod.AppErrorBoundary).toBeDefined();
    expect(mod.ErrorFallback).toBeDefined();
  });
});
