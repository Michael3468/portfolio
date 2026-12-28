import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const render = vi.fn();
  const createRoot = vi.fn(() => ({ render }));

  return { createRoot, render };
});

vi.mock('react-dom/client', () => ({ createRoot: mocks.createRoot }));
vi.mock('./App', () => ({ default: () => null }));

/**
 * Тесты точки входа приложения: монтирование в `#root` и обёртка в `StrictMode`.
 */
describe('main', () => {
  beforeEach(() => {
    vi.resetModules();
    mocks.createRoot.mockClear();
    mocks.render.mockClear();
    const root = document.createElement('div');
    root.id = 'root';
    document.body.replaceChildren(root);
  });

  /**
   * Проверяет, что точка входа создаёт корень на элементе `#root` и рендерит приложение.
   * @returns {Promise<void>} Промис завершения асинхронной проверки.
   */
  it('монтирует приложение в элемент #root', async () => {
    await import('./main');

    expect(mocks.createRoot).toHaveBeenCalledWith(document.getElementById('root'));
    expect(mocks.render).toHaveBeenCalledTimes(1);
  });

  /**
   * Проверяет, что приложение рендерится внутри `StrictMode`.
   * @returns {Promise<void>} Промис завершения асинхронной проверки.
   */
  it('оборачивает приложение в StrictMode', async () => {
    await import('./main');

    const renderedElement = mocks.render.mock.calls[0]?.[0] as { type?: unknown };

    expect(renderedElement.type).toBe(StrictMode);
  });
});
