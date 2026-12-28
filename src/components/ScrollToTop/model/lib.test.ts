import { afterEach, describe, expect, it, vi } from 'vitest';

import { focusPageHeading } from './lib';

/**
 * Ждёт, пока выполнятся отложенные колбэки `MutationObserver`.
 *
 * @returns Промис, который резолвится в следующей макро-задаче.
 */
const flushMutations = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

/**
 * Набор тестов для `focusPageHeading`.
 *
 * Проверяет перенос фокуса на существующий заголовок, ожидание заголовка
 * ленивой страницы через `MutationObserver` и отключение наблюдения очисткой.
 */
describe('focusPageHeading', () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  /**
   * Проверяет, что готовый `h1` получает фокус без прокрутки и попадает вне tab-порядка.
   */
  it('focuses an existing heading outside the tab order without scrolling', () => {
    const heading = document.createElement('h1');
    heading.textContent = 'Projects';
    document.body.replaceChildren(heading);
    const focusSpy = vi.spyOn(heading, 'focus');

    const cleanup = focusPageHeading(document);

    expect(heading).toHaveFocus();
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });

    cleanup();
  });

  /**
   * Проверяет, что без заголовка наблюдение продолжается после чужих мутаций
   * и фокусирует `h1`, когда ленивая страница его добавляет.
   */
  it('waits for a lazy page heading and focuses it when it appears', async () => {
    const cleanup = focusPageHeading(document);

    // Посторонняя мутация без заголовка не должна завершать наблюдение.
    const placeholder = document.createElement('div');
    document.body.append(placeholder);
    await flushMutations();
    expect(document.activeElement).toBe(document.body);

    const heading = document.createElement('h1');
    heading.textContent = 'About page';
    document.body.append(heading);
    await flushMutations();

    expect(heading).toHaveFocus();
    expect(heading).toHaveAttribute('tabindex', '-1');

    cleanup();
  });

  /**
   * Проверяет, что очистка отключает `MutationObserver` до появления заголовка.
   */
  it('stops observing the DOM after cleanup', async () => {
    const cleanup = focusPageHeading(document);
    cleanup();

    const heading = document.createElement('h1');
    heading.textContent = 'About page';
    document.body.append(heading);
    await flushMutations();

    expect(heading).not.toHaveFocus();
  });
});
