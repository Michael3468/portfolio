import { afterEach, describe, expect, it, vi } from 'vitest';

import { REDUCED_MOTION_QUERY, resetMatchMedia, setMatchMedia } from './matchMedia';

/**
 * Тесты управляемого мока `window.matchMedia` (см. `./matchMedia.ts`).
 *
 * Мок устанавливается глобально в `setupTests.ts`, поэтому здесь проверяется
 * его поведение: значения по умолчанию, произвольные запросы, подписки на
 * событие `change` и сброс состояния между тестами.
 */
describe('matchMedia mock', () => {
  afterEach(() => {
    resetMatchMedia();
  });

  /**
   * Проверяет, что для одного запроса возвращается один и тот же объект,
   * а по умолчанию `matches` равен `false`.
   */
  it('returns a stable object per query with matches false by default', () => {
    const first = window.matchMedia(REDUCED_MOTION_QUERY);
    const second = window.matchMedia(REDUCED_MOTION_QUERY);

    expect(first).toBe(second);
    expect(first.matches).toBe(false);
    expect(first.media).toBe(REDUCED_MOTION_QUERY);
  });

  /**
   * Проверяет, что `setMatchMedia` без запроса управляет именно
   * `prefers-reduced-motion: reduce`.
   */
  it('sets matches for the reduced-motion query by default', () => {
    setMatchMedia(true);

    expect(window.matchMedia(REDUCED_MOTION_QUERY).matches).toBe(true);
  });

  /**
   * Проверяет поддержку произвольного запроса: изменение одного запроса
   * не затрагивает остальные.
   */
  it('sets matches for an arbitrary query', () => {
    const query = '(min-width: 768px)';
    setMatchMedia(true, query);

    expect(window.matchMedia(query).matches).toBe(true);
    expect(window.matchMedia(REDUCED_MOTION_QUERY).matches).toBe(false);
  });

  /**
   * Проверяет, что подписчик `addEventListener('change')` получает событие
   * с корректными `matches` и `media`.
   */
  it('notifies addEventListener subscribers with a change event', () => {
    const listener = vi.fn();
    window.matchMedia(REDUCED_MOTION_QUERY).addEventListener('change', listener);

    setMatchMedia(true);

    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0][0] as MediaQueryListEvent;
    expect(event.matches).toBe(true);
    expect(event.media).toBe(REDUCED_MOTION_QUERY);
  });

  /**
   * Проверяет, что `removeEventListener('change')` отписывает слушателя.
   */
  it('removes addEventListener subscribers', () => {
    const listener = vi.fn();
    const list = window.matchMedia(REDUCED_MOTION_QUERY);
    list.addEventListener('change', listener);
    list.removeEventListener('change', listener);

    setMatchMedia(true);

    expect(listener).not.toHaveBeenCalled();
  });

  /**
   * Проверяет, что подписка на событие другого типа игнорируется.
   */
  it('ignores addEventListener calls for other event types', () => {
    const listener = vi.fn();
    window.matchMedia(REDUCED_MOTION_QUERY).addEventListener('mouseover', listener);

    setMatchMedia(true);

    expect(listener).not.toHaveBeenCalled();
  });

  /**
   * Проверяет, что отписка от события другого типа не снимает
   * существующего подписчика на `change`.
   */
  it('ignores removeEventListener calls for other event types', () => {
    const listener = vi.fn();
    const list = window.matchMedia(REDUCED_MOTION_QUERY);
    list.addEventListener('change', listener);
    list.removeEventListener('mouseover', listener);

    setMatchMedia(true);

    expect(listener).toHaveBeenCalledTimes(1);
  });

  /**
   * Проверяет, что обработчик `onchange` вызывается при изменении запроса.
   */
  it('invokes the onchange handler on change', () => {
    const list = window.matchMedia(REDUCED_MOTION_QUERY);
    const onchange = vi.fn();
    list.onchange = onchange;

    setMatchMedia(true);

    expect(onchange).toHaveBeenCalledTimes(1);
  });

  /**
   * Проверяет, что `resetMatchMedia` возвращает `matches` к значению по умолчанию.
   */
  it('resets matches to the default', () => {
    setMatchMedia(true);
    resetMatchMedia();

    expect(window.matchMedia(REDUCED_MOTION_QUERY).matches).toBe(false);
  });
});
