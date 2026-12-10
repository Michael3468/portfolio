import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import PageLoader from './PageLoader';

describe('PageLoader', () => {
  it('exposes the loading state to assistive technologies', () => {
    render(<PageLoader />);

    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('renders a decorative spinner', () => {
    const { container } = render(<PageLoader />);

    const spinner = container.querySelector('.page-loader__spinner');
    expect(spinner).toBeInTheDocument();
    expect(spinner).toHaveAttribute('aria-hidden', 'true');
  });
});
