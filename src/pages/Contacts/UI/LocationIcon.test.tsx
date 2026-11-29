import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import LocationIcon from './LocationIcon';

/**
 * Тесты иконки Location: доступное имя из `label`, роль `img`
 * и декоративные атрибуты SVG.
 */
describe('LocationIcon', () => {
  it('renders an accessible svg icon with the provided label', () => {
    render(<LocationIcon label="Location" />);

    const icon = screen.getByRole('img', { name: 'Location' });
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(icon).toHaveAttribute('focusable', 'false');
    expect(icon).toHaveClass('contact-item__icon');
  });
});
