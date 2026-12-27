import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ContactItem as ContactItemData } from '@/pages/Contacts/Contacts.types';

import ContactItem from './ContactItem';

/**
 * Вспомогательная функция для создания тестовых данных элемента контакта.
 *
 * @param item - Данные элемента контакта.
 * @returns Объект типа `ContactItem` для рендера компонента.
 */
const createItem = (overrides: Partial<ContactItemData>): ContactItemData => ({
  id: 'telegram',
  title: 'Telegram',
  ...overrides,
});

/**
 * Набор тестов для элемента списка контактов страницы «Контакты».
 * Проверяет рендеринг текста, ссылки и применение стилей.
 */
describe('ContactItem', () => {
  /**
   * Проверяет, что компонент рендерит заголовок секции.
   */
  it('renders the section title', () => {
    render(<ContactItem item={createItem({ title: 'Telegram' })} />);

    expect(screen.getByRole('heading', { name: 'Telegram:' })).toBeInTheDocument();
  });

  /**
   * Проверяет, что заголовок и текст контакта рендерятся в одной строке.
   */
  it('renders the title and text in one heading', () => {
    render(
      <ContactItem
        item={createItem({ id: 'telegram', title: 'Telegram', text: '@mikhail3468' })}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Telegram: @mikhail3468' })).toBeInTheDocument();
  });

  /**
   * Проверяет, что при заданной иконке Telegram вместо текстового заголовка
   * рендерится SVG-самолётик, а `title` становится его доступной подписью.
   */
  it('renders the telegram icon instead of the title when icon is set', () => {
    render(
      <ContactItem
        item={createItem({
          id: 'telegram',
          title: 'Telegram',
          icon: 'telegram',
          link: { href: 'https://t.me/mikhail3468', label: '@mikhail3468' },
        })}
      />,
    );

    const icon = screen.getByRole('img', { name: 'Telegram' });
    expect(icon).toBeInTheDocument();
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(screen.queryByText(/Telegram:/)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Telegram @mikhail3468' })).toContainElement(icon);
  });

  /**
   * Проверяет, что при заданной иконке Email вместо текстового заголовка
   * рендерится SVG-конверт, а `title` становится его доступной подписью.
   */
  it('renders the email icon instead of the title when icon is set', () => {
    render(
      <ContactItem
        item={createItem({
          id: 'email',
          title: 'Email',
          icon: 'email',
          link: { href: 'mailto:mikhail3468@yandex.ru', label: 'mikhail3468@yandex.ru' },
        })}
      />,
    );

    const icon = screen.getByRole('img', { name: 'Email' });
    expect(icon).toBeInTheDocument();
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(screen.queryByText(/Email:/)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Email mikhail3468@yandex.ru' })).toContainElement(
      icon,
    );
  });

  /**
   * Проверяет, что открытая ссылка рендерится в одной строке с заголовком,
   * без промежуточной подписи и обёртки в абзац.
   */
  it('renders the visible link next to the title', () => {
    render(
      <ContactItem
        item={createItem({
          id: 'telegram',
          title: 'Telegram',
          link: { href: 'https://t.me/mikhail3468', label: '@mikhail3468' },
        })}
      />,
    );

    const link = screen.getByRole('link', { name: '@mikhail3468' });
    expect(link).toHaveAttribute('href', 'https://t.me/mikhail3468');
    expect(link).toHaveAttribute('rel', 'nofollow');
    expect(link.closest('p')).toBeNull();
    expect(screen.getByRole('heading', { name: /Telegram/ })).toContainElement(link);
  });

  /**
   * Проверяет, что класс `text-shadow` применяется к заголовку
   * только для контактов, помеченных флагом `withTextShadow`.
   */
  it('applies the text-shadow class only when withTextShadow is set', () => {
    const { rerender } = render(
      <ContactItem
        item={createItem({
          id: 'telegram',
          title: 'Telegram',
          link: { href: 'https://t.me/mikhail3468', label: '@mikhail3468' },
          withTextShadow: true,
        })}
      />,
    );

    expect(screen.getByRole('heading', { name: /Telegram/ })).toHaveClass('text-shadow');

    rerender(
      <ContactItem
        item={createItem({
          id: 'telegram',
          title: 'Telegram',
          link: { href: 'https://t.me/mikhail3468', label: '@mikhail3468' },
        })}
      />,
    );

    expect(screen.getByRole('heading', { name: /Telegram/ })).not.toHaveClass('text-shadow');
  });

  /**
   * Проверяет ветку без значения: если у контакта нет ни `text`, ни `link`,
   * заголовок рендерится, а значения и ссылки в разметке нет.
   */
  it('renders only the title when neither text nor link is provided', () => {
    const { container } = render(
      <ContactItem item={createItem({ id: 'telegram', title: 'Telegram' })} />,
    );

    expect(screen.getByRole('heading', { name: 'Telegram:' })).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(container.querySelector('a')).toBeNull();
  });

  /**
   * Проверяет пропсы последовательной анимации: до старта курсора нет,
   * после старта значение набирается и остаётся, а по завершении вызывается
   * `onTypingComplete`.
   */
  it('types the value after start and reports completion', () => {
    vi.useFakeTimers();
    const onTypingComplete = vi.fn();
    const item = createItem({
      id: 'telegram',
      title: 'Telegram',
      icon: 'telegram',
      link: { href: 'https://t.me/mikhail3468', label: '@mikhail3468' },
    });

    const { container, rerender, unmount } = render(
      <ContactItem
        item={item}
        isStarted={false}
        isActive={false}
        onTypingComplete={onTypingComplete}
      />,
    );

    try {
      const visualText = () => container.querySelector('.animation-typing__text');
      expect(visualText()?.textContent).toBe('');
      expect(container.querySelector('.typing-cursor')).not.toBeInTheDocument();

      rerender(<ContactItem item={item} isStarted isActive onTypingComplete={onTypingComplete} />);
      expect(container.querySelector('.typing-cursor')).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime('@mikhail3468'.length * 80);
      });

      expect(visualText()?.textContent).toBe('@mikhail3468');
      expect(onTypingComplete).toHaveBeenCalledTimes(1);

      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(visualText()?.textContent).toBe('@mikhail3468');
    } finally {
      unmount();
      vi.useRealTimers();
    }
  });
});
