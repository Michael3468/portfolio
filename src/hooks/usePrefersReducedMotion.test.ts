import { act, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { setMatchMedia } from '@/test/matchMedia';

import { usePrefersReducedMotion } from './usePrefersReducedMotion';

/**
 * Тесты хука `usePrefersReducedMotion`: чтение настройки и реакция
 * на её изменение во время работы приложения.
 */
describe('usePrefersReducedMotion', () => {
  /**
   * Проверяет, что по умолчанию настройка выключена.
   */
  it('returns false when reduced motion is not requested', () => {
    const { result } = renderHook(() => usePrefersReducedMotion());

    expect(result.current).toBe(false);
  });

  /**
   * Проверяет, что включённая в системе настройка читается при первом рендере.
   */
  it('returns true when the system requests reduced motion', () => {
    setMatchMedia(true);

    const { result } = renderHook(() => usePrefersReducedMotion());

    expect(result.current).toBe(true);
  });

  /**
   * Проверяет, что хук обновляется при переключении настройки без перезагрузки.
   */
  it('updates when the system preference changes', () => {
    const { result } = renderHook(() => usePrefersReducedMotion());

    act(() => setMatchMedia(true));
    expect(result.current).toBe(true);

    act(() => setMatchMedia(false));
    expect(result.current).toBe(false);
  });

  /**
   * Проверяет, что при серверном рендере используется безопасное значение `false`,
   * даже если системная настройка включена.
   */
  it('returns false during server rendering', () => {
    setMatchMedia(true);

    /**
     * Тестовый компонент, выводящий значение хука.
     *
     * @returns {ReturnType<typeof createElement>} Элемент со строковым значением настройки.
     */
    function ReducedMotionProbe() {
      return createElement('span', null, String(usePrefersReducedMotion()));
    }

    expect(renderToString(createElement(ReducedMotionProbe))).toContain('false');
  });
});
