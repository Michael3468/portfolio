import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import Footer from './Footer';

describe('Footer', () => {
  it('renders the copyright text', () => {
    render(<Footer />);

    const currentYear = new Date().getFullYear();

    expect(screen.getByText(`© ${currentYear}`)).toBeInTheDocument();
  });

  it('does not render any links', () => {
    render(<Footer />);

    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });
});
