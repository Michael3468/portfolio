import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import AnimationTyping from './AnimationTyping';

/**
 * Возвращает визуально набранный текст без доступной копии и курсора.
 *
 * @param container - Корневой контейнер результата рендера.
 * @returns Текст, который в данный момент «напечатан» в анимации.
 */
const getTypedText = (container: HTMLElement): string =>
  container.querySelector('.animation-typing__text')?.textContent ?? '';

/**
 * Набор тестов для компонента анимации «печатной машинки» (AnimationTyping).
 * Проверяет посимвольный набор текста, паузу и удаление, мигание курсора,
 * применение className/style и сброс отображения при смене текста.
 * Все таймеры компонента — реальные setTimeout/setInterval, поэтому тесты
 * используют vi.useFakeTimers().
 */
describe('AnimationTyping', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /**
   * Проверяет, что до начала набора компонент рендерит пустой текст
   * и блок-курсор с классом typing-cursor.
   */
  it('renders an empty text with a cursor before typing starts', () => {
    const { container } = render(<AnimationTyping text="Hi" />);

    const cursor = container.querySelector('.typing-cursor');
    expect(cursor).toBeInTheDocument();
    // Курсор не содержит текста, поэтому визуальный текст пока пуст
    expect(getTypedText(container)).toBe('');
  });

  /**
   * Проверяет доступность: анимированная визуальная часть и курсор скрыты
   * от скринридеров, а стабильный текст доступен один раз и не зависит
   * от текущего кадра анимации.
   */
  it('exposes a stable accessible text and hides the animated copy', () => {
    const { container } = render(<AnimationTyping text="Full-Stack Developer" />);

    const accessibleText = container.querySelector('.animation-typing__sr-only');
    const visualText = container.querySelector('.animation-typing__text');
    const cursor = container.querySelector('.typing-cursor');

    expect(accessibleText).toHaveTextContent('Full-Stack Developer');
    expect(visualText).toHaveAttribute('aria-hidden', 'true');
    expect(cursor?.closest('[aria-hidden="true"]')).toBe(visualText);
    expect(getTypedText(container)).toBe('');

    act(() => {
      vi.advanceTimersByTime(80);
    });

    // Визуальная часть набирается, а доступный текст остаётся полным.
    expect(getTypedText(container)).toBe('F');
    expect(accessibleText).toHaveTextContent('Full-Stack Developer');
  });

  /**
   * Проверяет, что текст появляется посимвольно: после каждого интервала
   * typingSpeed добавляется ровно один символ.
   */
  it('types the text character by character', () => {
    const { container } = render(<AnimationTyping text="abc" typingSpeed={80} />);

    act(() => {
      vi.advanceTimersByTime(80);
    });
    expect(getTypedText(container)).toBe('a');

    act(() => {
      vi.advanceTimersByTime(160);
    });
    expect(getTypedText(container)).toBe('abc');
  });

  /**
   * Проверяет полный цикл: после набора текста, паузы pauseBeforeDelete
   * и перехода через фазу «pausing» текст удаляется посимвольно,
   * а после паузы pauseBeforeType набор начинается заново.
   */
  it('deletes the text after the pause and starts typing again', () => {
    const { container } = render(<AnimationTyping text="ab" typingSpeed={50} deletingSpeed={25} />);

    // Текст полностью напечатан
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(getTypedText(container)).toBe('ab');

    // Пауза перед удалением (2000) + переход 'pausing' (0) + удаление с запасом
    act(() => {
      vi.advanceTimersByTime(2000 + 300);
    });
    expect(getTypedText(container)).toBe('');

    // Пауза перед новым набором (800) → цикл начинается заново,
    // короткий текст «ab» успевает напечататься полностью
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(getTypedText(container)).toBe('ab');
  });

  /**
   * Проверяет мигание курсора: интервал мигания равен cursorBlinkSpeed * 500 мс,
   * opacity курсора попеременно становится 1 и 0.
   */
  it('blinks the cursor', () => {
    const { container } = render(<AnimationTyping text="x" />);

    const cursor = container.querySelector('.typing-cursor') as HTMLElement;
    expect(cursor.style.opacity).toBe('1');

    // cursorBlinkSpeed по умолчанию 0.6 → интервал 300 мс
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(cursor.style.opacity).toBe('0');

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(cursor.style.opacity).toBe('1');
  });

  /**
   * Проверяет, что className и style применяются к элементу-обёртке.
   */
  it('applies className and style to the wrapper element', () => {
    const { container } = render(
      <AnimationTyping text="hi" className="neon-text" style={{ display: 'inline' }} />,
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toHaveClass('neon-text');
    expect(wrapper).toHaveStyle({ display: 'inline' });
  });

  /**
   * Проверяет, что при изменении пропа text набранный текст сбрасывается
   * и цикл начинается заново с пустого состояния.
   */
  it('resets the displayed text when the text prop changes', () => {
    const { container, rerender } = render(<AnimationTyping text="old" />);

    act(() => {
      vi.advanceTimersByTime(80 * 3);
    });
    expect(getTypedText(container)).toBe('old');

    rerender(<AnimationTyping text="new text" />);
    expect(getTypedText(container)).toBe('');
  });

  /**
   * Проверяет, что изменение только скорости набора (без смены текста)
   * не сбрасывает уже набранную часть: цикл продолжается с того же места.
   */
  it('keeps the typed text when only the typing speed changes', () => {
    const { container, rerender } = render(<AnimationTyping text="abc" typingSpeed={80} />);

    act(() => {
      vi.advanceTimersByTime(160);
    });
    expect(getTypedText(container)).toBe('ab');

    rerender(<AnimationTyping text="abc" typingSpeed={40} />);

    expect(getTypedText(container)).toBe('ab');
  });

  /**
   * Проверяет, что запоздавший таймер после размонтирования не обновляет
   * состояние: цикл видит флаг cancelled и завершается без ошибок.
   */
  it('does not update state when a timer fires after unmount', () => {
    // Не даём очистке эффекта отменить таймер, чтобы callback всё же выполнился.
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { unmount } = render(<AnimationTyping text="abc" typingSpeed={80} />);
    unmount();

    act(() => {
      vi.advanceTimersByTime(80);
    });

    expect(errorSpy).not.toHaveBeenCalled();

    clearTimeoutSpy.mockRestore();
    errorSpy.mockRestore();
  });

  /**
   * Проверяет пустой текст: набирать нечего, поэтому отображается только курсор,
   * а ошибок при прокрутке таймеров нет.
   */
  it('renders only the cursor for empty text', () => {
    const { container } = render(<AnimationTyping text="" />);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(getTypedText(container)).toBe('');
    expect(container.querySelector('.typing-cursor')).toBeInTheDocument();
  });

  /**
   * Проверяет режим без зацикливания: после полного набора текст остаётся
   * на экране, а колбэк `onComplete` вызывается ровно один раз.
   */
  it('keeps the typed text and calls onComplete once when loop is disabled', () => {
    const onComplete = vi.fn();
    const { container, rerender } = render(
      <AnimationTyping text="ab" typingSpeed={50} loop={false} onComplete={onComplete} />,
    );

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(getTypedText(container)).toBe('ab');
    expect(onComplete).toHaveBeenCalledTimes(1);

    // Даже спустя время удаления текст не стирается и колбэк не повторяется.
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(getTypedText(container)).toBe('ab');
    expect(onComplete).toHaveBeenCalledTimes(1);

    // Перезапуск эффекта (смена скорости) не дублирует onComplete.
    rerender(<AnimationTyping text="ab" typingSpeed={40} loop={false} onComplete={onComplete} />);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(getTypedText(container)).toBe('ab');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  /**
   * Проверяет, что до `start={true}` набор не начинается: визуальный текст
   * пуст, таймеры не двигают его, а после запуска набор идёт как обычно.
   */
  it('waits for start before typing begins', () => {
    const { container, rerender } = render(<AnimationTyping text="ab" start={false} />);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(getTypedText(container)).toBe('');

    rerender(<AnimationTyping text="ab" start />);
    act(() => {
      vi.advanceTimersByTime(80);
    });
    expect(getTypedText(container)).toBe('a');

    act(() => {
      vi.advanceTimersByTime(80);
    });
    expect(getTypedText(container)).toBe('ab');
  });

  /**
   * Проверяет скрытие курсора пропом `showCursor={false}`.
   */
  it('hides the cursor when showCursor is false', () => {
    const { container } = render(<AnimationTyping text="x" showCursor={false} />);

    expect(container.querySelector('.typing-cursor')).not.toBeInTheDocument();
  });

  /**
   * Проверяет пустой текст в режиме без зацикливания: набор завершается
   * сразу после первого тика и вызывает `onComplete`.
   */
  it('completes immediately for empty text when loop is disabled', () => {
    const onComplete = vi.fn();
    const { container } = render(<AnimationTyping text="" loop={false} onComplete={onComplete} />);

    act(() => {
      vi.advanceTimersByTime(80);
    });

    expect(getTypedText(container)).toBe('');
    expect(container.querySelector('.typing-cursor')).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  /**
   * Проверяет кастомную скорость мигания курсора: интервал и transition
   * вычисляются из `cursorBlinkSpeed`.
   */
  it('uses a custom cursor blink speed', () => {
    const { container } = render(<AnimationTyping text="x" cursorBlinkSpeed={1} />);

    const cursor = container.querySelector('.typing-cursor') as HTMLElement;
    expect(cursor.style.transition).toBe('opacity 0.5s');
    expect(cursor.style.opacity).toBe('1');

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(cursor.style.opacity).toBe('0');
  });
});
