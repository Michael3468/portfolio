import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import Home from './Home';

/**
 * Тест страницы Home.
 *
 * Проверяет корректность рендера главной страницы: заголовок,
 * секции навыков и списки используемых технологий.
 */
describe('Home page', () => {
  /**
   * Проверяет, что на странице отображаются заголовок первого уровня
   * и секции навыков Frontend, Backend и Testing.
   */
  it('renders the header and the skills sections', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Frontend' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Backend' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Testing' })).toBeInTheDocument();
  });

  /**
   * Проверяет, что главная страница добавляет в head JSON-LD Person и WebSite.
   */
  it('adds Person and WebSite JSON-LD to the document head', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );

    const jsonLd = JSON.parse(
      document.querySelector('script[type="application/ld+json"]')?.textContent ?? '',
    ) as { readonly '@graph': readonly { readonly '@type': string }[] };

    expect(jsonLd['@graph'].map((node) => node['@type'])).toEqual(
      expect.arrayContaining(['Person', 'WebSite']),
    );
  });

  /**
   * Проверяет, что на странице отображаются списки технологий
   * фронтенда (TypeScript), бэкенда (NodeJS) и тестирования (Vitest).
   */
  it('renders the frontend, backend and testing tech lists', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );

    expect(screen.getByText(/TypeScript/i)).toBeInTheDocument();
    expect(screen.getByText(/NodeJS/i)).toBeInTheDocument();
    expect(screen.getByText(/Vitest/i)).toBeInTheDocument();
    expect(screen.getByText(/Playwright/i)).toBeInTheDocument();
  });
});
