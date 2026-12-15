import { useSyncExternalStore } from 'react';

/** Медиазапрос системной настройки «уменьшить движение». */
export const PREFERS_REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Подписывается на изменение системной настройки «уменьшить движение».
 *
 * @param onStoreChange - Колбэк React, который вызывается при смене настройки.
 * @returns Функция отписки от события `change`.
 */
const subscribe = (onStoreChange: () => void): (() => void) => {
  const mediaQueryList = window.matchMedia(PREFERS_REDUCED_MOTION_QUERY);
  mediaQueryList.addEventListener('change', onStoreChange);

  return () => mediaQueryList.removeEventListener('change', onStoreChange);
};

/**
 * Возвращает текущее значение системной настройки «уменьшить движение».
 *
 * @returns {boolean} `true`, если включён `prefers-reduced-motion: reduce`.
 */
const getSnapshot = (): boolean => window.matchMedia(PREFERS_REDUCED_MOTION_QUERY).matches;

/**
 * Следит за системной настройкой `prefers-reduced-motion`.
 *
 * В отличие от разового чтения `window.matchMedia(...).matches`, хук
 * перерисовывает компонент при переключении настройки в системе, поэтому
 * автодвижение останавливается и возобновляется без перезагрузки страницы.
 *
 * @returns {boolean} `true`, если анимации и автодвижение следует отключить.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
