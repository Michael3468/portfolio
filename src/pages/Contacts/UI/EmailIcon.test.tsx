import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import EmailIcon from './EmailIcon';

/**
 * Тесты иконки Email: доступное имя из `label`, роль `img`
 * и декоративные атрибуты SVG.
 */
describe('EmailIcon', () => {
  it('renders an accessible svg icon with the provided label', () => {
    render(<EmailIcon label="Email" />);

    const icon = screen.getByRole('img', { name: 'Email' });
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(icon).toHaveAttribute('focusable', 'false');
    expect(icon).toHaveClass('contact-item__icon');
  });
});
