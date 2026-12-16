import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import Header from './Header';

/**
 * Набор тестов для компонента шапки (Header).
 * Шапка состоит из OrbsTitle (заголовок с анимацией букв) и AnimationTyping
 * (подзаголовок «печатной машинки», который начинает с пустого текста).
 * Тесты набора AnimationTyping используют фейковые таймеры.
 */
describe('Header', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  /**
   * Проверяет, что имя выводится заголовком h1: доступное имя задаётся
   * через aria-label (буквы скрыты для скринридеров), а каждая буква
   * рендерится элементом .orbs__letter.
   */
  it('renders the name as the main heading', () => {
    const { container } = render(<Header />);

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveAttribute('aria-label', "Hi, I'm Mikhail");
    expect(container.querySelectorAll('.orbs__letter')).toHaveLength("Hi, I'm Mikhail".length);
  });

  /**
   * Проверяет подзаголовок «печатной машинки»: до начала набора виден
   * только курсор, а после прохождения таймингов (20 символов * 80 мс)
   * выводится полный текст «Full-Stack Developer». Для скринридеров
   * с самого начала доступна стабильная копия текста.
   */
  it('renders the typing subtitle with a cursor', () => {
    vi.useFakeTimers();
    const { container } = render(<Header />);

    const subtitle = container.querySelector('.header__text');
    const typedText = container.querySelector('.animation-typing__text');
    const accessibleText = container.querySelector('.animation-typing__sr-only');

    expect(subtitle).toBeInTheDocument();
    expect(accessibleText).toHaveTextContent('Full-Stack Developer');
    expect(typedText).toHaveAttribute('aria-hidden', 'true');

    // До начала набора визуальный текст пуст, виден только курсор
    expect(container.querySelector('.typing-cursor')).toBeInTheDocument();
    expect(typedText?.textContent).toBe('');

    // Полный текст «Full-Stack Developer» (20 символов) набирается за 20 * 80 мс
    act(() => {
      vi.advanceTimersByTime(20 * 80);
    });
    expect(typedText?.textContent).toBe('Full-Stack Developer');
  });
});
