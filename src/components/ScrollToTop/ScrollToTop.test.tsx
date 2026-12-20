import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { lazy, Suspense } from 'react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ScrollToTop from './ScrollToTop';

/**
 * Набор тестов для компонента ScrollToTop.
 *
 * Проверяет прокрутку к началу при монтировании и смене маршрута, перенос
 * фокуса на заголовок новой страницы (включая ленивую загрузку) и отсутствие
 * перехвата фокуса при первой загрузке.
 */
describe('ScrollToTop', () => {
  /**
   * После каждого теста восстанавливает все моки, созданные через vi.spyOn.
   */
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * Проверяет, что при монтировании компонента вызывается window.scrollTo(0, 0).
   */
  it('scrolls to the top on mount', () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo');

    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
      </MemoryRouter>,
    );

    expect(scrollToSpy).toHaveBeenCalledWith(0, 0);
  });

  /**
   * Проверяет, что при смене маршрута (переход по ссылке)
   * прокрутка к началу страницы выполняется повторно.
   */
  it('scrolls to the top again when the route changes', () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo');

    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Link to="/about">About</Link>} />
          <Route path="/about" element={<div>About page</div>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('link', { name: 'About' }));

    expect(scrollToSpy).toHaveBeenCalledTimes(2);
    expect(scrollToSpy).toHaveBeenLastCalledWith(0, 0);
  });

  /**
   * Проверяет, что начальная загрузка не перехватывает фокус у пользователя.
   */
  it('does not move focus to the heading on initial load', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<h1>Home</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    const heading = screen.getByRole('heading', { level: 1, name: 'Home' });

    expect(heading).not.toHaveFocus();
    expect(heading).not.toHaveAttribute('tabindex');
  });

  /**
   * Проверяет, что после SPA-перехода фокус уходит с ссылки навбара
   * на заголовок новой страницы и остаётся доступным для программного фокуса.
   */
  it('moves focus to the heading of the new page after SPA navigation', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <Link to="/projects">Projects</Link>
        <Routes>
          <Route path="/" element={<h1>Home</h1>} />
          <Route path="/projects" element={<h1>Projects</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: 'Projects' });
    link.focus();
    fireEvent.click(link);

    const heading = screen.getByRole('heading', { level: 1, name: 'Projects' });

    expect(heading).toHaveFocus();
    expect(heading).toHaveAttribute('tabindex', '-1');
  });

  /**
   * Проверяет, что для ленивой страницы фокус ждёт появления `h1`
   * после окончания загрузки и не теряется на индикаторе загрузки.
   */
  it('waits for the heading of a lazy page before moving focus', async () => {
    const About = lazy(async () => {
      await Promise.resolve();
      return { default: () => <h1>About</h1> };
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <Link to="/about">About</Link>
        <Routes>
          <Route path="/" element={<h1>Home</h1>} />
          <Route
            path="/about"
            element={
              <Suspense fallback={<p>Loading…</p>}>
                <About />
              </Suspense>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('link', { name: 'About' }));

    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();

    const heading = await screen.findByRole('heading', { level: 1, name: 'About' });
    await waitFor(() => {
      expect(heading).toHaveFocus();
    });
  });
});
