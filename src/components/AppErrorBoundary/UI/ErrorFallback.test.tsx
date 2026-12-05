import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { reloadPage } from '../model/lib';
import ErrorFallback from './ErrorFallback';

vi.mock('../model/lib', () => ({ reloadPage: vi.fn() }));

describe('ErrorFallback', () => {
  it('renders the fallback message and reload button', () => {
    render(<ErrorFallback resetErrorBoundary={vi.fn()} />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeVisible();
  });

  it('resets the boundary and reloads the page', async () => {
    const user = userEvent.setup();
    const resetErrorBoundary = vi.fn();

    render(<ErrorFallback resetErrorBoundary={resetErrorBoundary} />);
    await user.click(screen.getByRole('button', { name: 'Reload page' }));

    expect(resetErrorBoundary).toHaveBeenCalledTimes(1);
    expect(reloadPage).toHaveBeenCalledTimes(1);
    expect(reloadPage).toHaveBeenCalledWith(window);
  });
});
