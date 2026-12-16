import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { projectsList } from '@/shared/constants';

import Projects, { ProjectsSectionBlock } from './Projects';

/**
 * Тесты страницы «Проекты».
 *
 * Проверяют корректность отображения секций проектов и тестовых заданий,
 * а также наличие ссылок на страницы деталей проектов.
 */
describe('Projects page', () => {
  /**
   * Проверяет, что у страницы есть единственный заголовок первого уровня
   * «Projects», а обе секции отображаются заголовками второго уровня
   * «Projects» и «Test Tasks».
   */
  it('renders a single page heading and the projects and test tasks sections', () => {
    render(
      <MemoryRouter>
        <Projects />
      </MemoryRouter>,
    );

    const pageHeadings = screen.getAllByRole('heading', { level: 1 });
    expect(pageHeadings).toHaveLength(1);
    expect(pageHeadings[0]).toHaveTextContent('Projects');

    const sectionHeadings = screen.getAllByRole('heading', { level: 2 });
    expect(sectionHeadings).toHaveLength(2);
    expect(sectionHeadings[0]).toHaveTextContent('PROJECTS');
    expect(sectionHeadings[1]).toHaveTextContent('TEST TASKS');
  });

  /**
   * Проверяет, что каждый слайдер секции получает доступное имя из заголовка секции,
   * чтобы скринридер мог найти его в списке областей страницы.
   */
  it('names each slider region after its section title', () => {
    render(
      <MemoryRouter>
        <Projects />
      </MemoryRouter>,
    );

    expect(screen.getByRole('region', { name: 'PROJECTS' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'TEST TASKS' })).toBeInTheDocument();
  });

  /**
   * Проверяет, что карточки проектов являются ссылками на страницы
   * их деталей с корректными маршрутами /project/15 и /project/29.
   */
  it('renders project cards linking to their detail pages', () => {
    render(
      <MemoryRouter>
        <Projects />
      </MemoryRouter>,
    );

    const reactLandingLinks = screen.getAllByRole('link', { name: /React Landing/ });
    expect(reactLandingLinks.length).toBeGreaterThan(0);
    expect(reactLandingLinks.some((link) => link.getAttribute('href') === '/project/15')).toBe(
      true,
    );
    expect(reactLandingLinks.some((link) => link.getAttribute('href') === '/project/29')).toBe(
      true,
    );
  });

  /**
   * Проверяет, что секция без флага isSlider рендерит проекты обычной сеткой,
   * а не слайдером.
   */
  it('renders a non-slider section as a plain grid', () => {
    const project = projectsList[0];
    const { container } = render(
      <MemoryRouter>
        <ProjectsSectionBlock section={{ title: 'GRID', projects: [project], isSlider: false }} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'GRID' })).toBeInTheDocument();
    expect(container.querySelector('.projects-slider')).not.toBeInTheDocument();

    const list = container.querySelector('.projects-list__block-items');
    expect(list).toBeInTheDocument();
    expect(list?.querySelectorAll('.project')).toHaveLength(1);
    expect(screen.getByRole('link', { name: new RegExp(project.title) })).toHaveAttribute(
      'href',
      `/project/${project.id}`,
    );
  });
});
