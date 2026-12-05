import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import AppErrorBoundary from './AppErrorBoundary';

/** Компонент, который всегда падает при рендере. */
function BrokenComponent(): never {
  throw new Error('Render failed');
}

describe('AppErrorBoundary', () => {
  beforeEach(() => {
    // React и сама граница пишут ошибку в консоль — в тестах это ожидаемо.
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the fallback when a child throws during render', () => {
    render(
      <AppErrorBoundary>
        <BrokenComponent />
      </AppErrorBoundary>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeVisible();
  });

  it('logs the caught error with the component stack', () => {
    render(
      <AppErrorBoundary>
        <BrokenComponent />
      </AppErrorBoundary>,
    );

    expect(console.error).toHaveBeenCalledWith(
      'Unhandled application error',
      expect.any(Error),
      expect.objectContaining({ componentStack: expect.any(String) }),
    );
  });

  it('accepts reset keys and resets the boundary when they change', () => {
    const { rerender } = render(
      <AppErrorBoundary resetKeys={['/projects']}>
        <BrokenComponent />
      </AppErrorBoundary>,
    );

    expect(screen.getByRole('button', { name: 'Reload page' })).toBeVisible();

    rerender(
      <AppErrorBoundary resetKeys={['/contacts']}>
        <p>Healthy content</p>
      </AppErrorBoundary>,
    );

    expect(screen.getByText('Healthy content')).toBeVisible();
  });
});
