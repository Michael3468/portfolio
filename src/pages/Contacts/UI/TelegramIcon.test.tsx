import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import TelegramIcon from './TelegramIcon';

/**
 * Тесты иконки Telegram: доступное имя из `label`, роль `img`
 * и декоративные атрибуты SVG.
 */
describe('TelegramIcon', () => {
  it('renders an accessible svg icon with the provided label', () => {
    render(<TelegramIcon label="Telegram" />);

    const icon = screen.getByRole('img', { name: 'Telegram' });
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(icon).toHaveAttribute('focusable', 'false');
    expect(icon).toHaveClass('contact-item__icon');
  });
});
