import { render, screen } from '@testing-library/react';
import { domAnimation, LazyMotion } from 'framer-motion';
import { describe, expect, it } from 'vitest';

import AnimationText from './index';

/**
 * Набор тестов для компонента анимации текста (AnimationText).
 * Проверяет разбиение строки на слова и буквы в зависимости
 * от типа анимации, а также замену пробелов на неразрывные.
 */
describe('AnimationText', () => {
  /**
   * Проверяет, что в режиме `words` текст разбивается на слова,
   * каждое из которых рендерится в отдельном элементе span.
   */
  it('splits text into words when animationType is words', () => {
    const { container } = render(<AnimationText text="frontend developer" animationType="words" />);

    expect(screen.getByText('frontend')).toBeInTheDocument();
    expect(screen.getByText('developer')).toBeInTheDocument();
    expect(container.querySelectorAll('span')).toHaveLength(2);
  });

  /**
   * Проверяет, что в режиме `letters` текст разбивается на отдельные буквы,
   * каждая из которых рендерится в собственном элементе span.
   */
  it('splits text into letters when animationType is letters', () => {
    const { container } = render(<AnimationText text="abc" animationType="letters" />);

    expect(container.querySelectorAll('span')).toHaveLength(3);
    expect(screen.getByText('a')).toBeInTheDocument();
    expect(screen.getByText('b')).toBeInTheDocument();
    expect(screen.getByText('c')).toBeInTheDocument();
  });

  /**
   * Проверяет, что в режиме `letters` обычные пробелы заменяются
   * на неразрывные (\u00A0), чтобы сохранить визуальные отступы.
   */
  it('replaces spaces with non-breaking spaces in letters mode', () => {
    const { container } = render(<AnimationText text="a b" animationType="letters" />);

    const spans = container.querySelectorAll('span');
    expect(spans).toHaveLength(3);
    // Сравниваем textContent напрямую: jest-dom нормализует неразрывные
    // пробелы (\u00A0) как обычные и схлопывает их в пустую строку.
    expect(spans[1].textContent).toBe('\u00A0');
  });

  /**
   * Проверяет, что при активных анимационных фичах (LazyMotion + domAnimation)
   * в режиме `words` запускается анимация контейнера: framer-motion вызывает
   * вариантную функцию `visible` (с кастомом по умолчанию) и рендерит слова.
   */
  it('resolves the visible variant and renders words with motion features', () => {
    render(
      <LazyMotion features={domAnimation}>
        <AnimationText text="react vite" animationType="words" />
      </LazyMotion>,
    );

    expect(screen.getByText('react')).toBeInTheDocument();
    expect(screen.getByText('vite')).toBeInTheDocument();
  });

  /**
   * Проверяет, что при активных анимационных фичах в режиме `letters`
   * анимация контейнера также запускается без ошибок и буквы рендерятся.
   */
  it('resolves the visible variant and renders letters with motion features', () => {
    const { container } = render(
      <LazyMotion features={domAnimation}>
        <AnimationText text="ab" animationType="letters" />
      </LazyMotion>,
    );

    expect(container.querySelectorAll('span')).toHaveLength(2);
    expect(screen.getByText('a')).toBeInTheDocument();
    expect(screen.getByText('b')).toBeInTheDocument();
  });

  /**
   * Проверяет, что `className` и `style` прокидываются в каждый span.
   */
  it('applies className and style to every rendered span', () => {
    const { container } = render(
      <AnimationText
        text="ab"
        animationType="letters"
        className="animated-word"
        style={{ color: 'red' }}
      />,
    );

    const spans = container.querySelectorAll('span');
    expect(spans).toHaveLength(2);
    spans.forEach((span) => {
      expect(span).toHaveClass('animated-word');
      // jsdom нормализует именованный цвет в rgb при чтении стиля.
      expect(span).toHaveStyle({ color: 'rgb(255, 0, 0)' });
    });
  });

  /**
   * Проверяет пустой текст: разбиение не даёт элементов, лишних span нет.
   */
  it('renders no elements for empty text', () => {
    const { container } = render(<AnimationText text="" animationType="letters" />);

    expect(container.querySelectorAll('span')).toHaveLength(0);
  });

  /**
   * Проверяет режим `words` с несколькими пробелами подряд:
   * пустые сегменты сохраняются как отдельные span.
   */
  it('keeps empty segments when words mode receives multiple spaces', () => {
    const { container } = render(<AnimationText text="a  b" animationType="words" />);

    const spans = Array.from(container.querySelectorAll('span'));
    expect(spans).toHaveLength(3);
    expect(spans.map((span) => span.textContent)).toEqual(['a', '', 'b']);
  });
});
