import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';

import { useDarkModeStore } from '@/store/darkModeStore';

import { INNER_SHADOW_COLOR_DARK } from '../model/constants';
import Project from './Project';

/** Моковые данные проекта, используемые во всех тестах карточки проекта. */
const projectProps = {
  title: 'React Landing',
  img: 'project.jpg',
  id: 15,
  background: 'rgb(0, 219, 255)',
};

/**
 * Тестовый набор для карточки проекта (компонент Project).
 * Проверяет рендеринг заголовка, ссылки на страницу проекта
 * и декоративного изображения (`alt=""`).
 */
describe('Project card', () => {
  beforeEach(() => {
    useDarkModeStore.setState({ darkMode: 'dark' });
  });

  /**
   * Проверяет, что карточка рендерит заголовок третьего уровня
   * и ссылку на страницу проекта с корректным адресом. Доступное имя
   * ссылки собирается только из заголовка, без дублирования из `alt` картинки.
   */
  it('renders the title and a link to the project page', () => {
    render(
      <MemoryRouter>
        <Project {...projectProps} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 3, name: 'React Landing' })).toBeInTheDocument();

    const link = screen.getByRole('link', { name: 'React Landing' });
    expect(link).toHaveAccessibleName('React Landing');
    expect(link).toHaveAttribute('href', '/project/15');
  });

  /**
   * Проверяет, что скрытая копия карточки в слайдере получает `inert`
   * и её ссылка исключается из tab-порядка: `aria-hidden` сам по себе
   * не мешает фокусу на дочерних элементах.
   */
  it('makes hidden copies inert and removes their links from the tab order', () => {
    const { container } = render(
      <MemoryRouter>
        <Project {...projectProps} ariaHidden />
      </MemoryRouter>,
    );

    const item = container.querySelector('.project');
    expect(item).toHaveAttribute('aria-hidden', 'true');
    expect(item).toHaveAttribute('inert');

    // getByRole не находит ссылку: она намеренно скрыта от дерева доступности.
    const link = container.querySelector('a');
    expect(link).toHaveAttribute('tabindex', '-1');
  });

  /**
   * Проверяет, что обычная (видимая) карточка не становится inert
   * и остаётся доступной с клавиатуры.
   */
  it('does not make a visible card inert', () => {
    const { container } = render(
      <MemoryRouter>
        <Project {...projectProps} />
      </MemoryRouter>,
    );

    const item = container.querySelector('.project');
    expect(item).not.toHaveAttribute('inert');

    const link = screen.getByRole('link', { name: 'React Landing' });
    expect(link).not.toHaveAttribute('tabindex');
  });

  /**
   * Проверяет, что переданные извне инлайн-стили (сдвиг карточки в окне слайдера)
   * объединяются с собственными стилями тени и цвета рамки.
   */
  it('merges custom inline styles with card styles', () => {
    const { container } = render(
      <MemoryRouter>
        <Project {...projectProps} style={{ translate: 'calc(2 * (var(--slide-w))) 0' }} />
      </MemoryRouter>,
    );

    const item = container.querySelector<HTMLElement>('.project');
    expect(item?.style.translate).toBe('calc(2 * (var(--slide-w))) 0');
    expect(item?.style.boxShadow).toContain(projectProps.background);
  });

  /**
   * Проверяет, что карточка рендерит декоративное изображение: `alt=""`,
   * корректный `src`, и картинка не попадает в дерево доступности.
   */
  it('renders the image as decorative', () => {
    const { container } = render(
      <MemoryRouter>
        <Project {...projectProps} />
      </MemoryRouter>,
    );

    const img = container.querySelector('.project__img');
    expect(img).toHaveAttribute('src', 'project.jpg');
    expect(img).toHaveAttribute('alt', '');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  /**
   * Проверяет, что после успешной загрузки изображения к нему
   * добавляется класс анимации появления `project__img_loaded`.
   */
  it('adds the loaded class to the image after the load event', () => {
    const { container } = render(
      <MemoryRouter>
        <Project {...projectProps} />
      </MemoryRouter>,
    );

    const img = container.querySelector('.project__img');
    expect(img).not.toBeNull();

    fireEvent.load(img as HTMLImageElement);

    expect(img).toHaveClass('project__img_loaded');
  });

  /**
   * Проверяет, что при пустой строке в качестве изображения карточка
   * рендерится без изображения и использует flex-выравнивание контейнера.
   */
  it('renders the card without an image when img is empty', () => {
    const { container } = render(
      <MemoryRouter>
        <Project {...projectProps} img="" />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(container.querySelector('.project')).toHaveStyle({ display: 'flex' });
  });

  /**
   * Проверяет, что в светлой теме карточка использует дефолтные цвета теней
   * вместо цвета фона проекта (тёмная тема покрыта остальными тестами).
   */
  it('uses the default shadow colors in the light theme', () => {
    useDarkModeStore.setState({ darkMode: 'light' });

    const { container } = render(
      <MemoryRouter>
        <Project {...projectProps} />
      </MemoryRouter>,
    );

    expect(container.querySelector('.project')).toHaveStyle({
      boxShadow: '0 0 0.6875rem black',
    });

    const link = container.querySelector('a');
    expect(link).toHaveStyle({ boxShadow: '0 0 0.625rem black inset' });
  });

  /**
   * Проверяет цвета теней в тёмной теме для карточки с изображением:
   * внешняя тень берёт `background` проекта, внутренняя — `INNER_SHADOW_COLOR_DARK`,
   * а CSS-переменная `--project-border-color` равна `background`.
   */
  it('uses the project background and dark inner shadow in the dark theme', () => {
    const { container } = render(
      <MemoryRouter>
        <Project {...projectProps} />
      </MemoryRouter>,
    );

    const item = container.querySelector<HTMLElement>('.project');
    expect(item?.style.boxShadow).toContain(projectProps.background);
    expect(item?.style.getPropertyValue('--project-border-color')).toBe(projectProps.background);

    const link = container.querySelector<HTMLElement>('a');
    expect(link?.style.boxShadow).toContain(INNER_SHADOW_COLOR_DARK);
    expect(link?.style.boxShadow).toContain('inset');
  });

  /**
   * Проверяет ту же тёмную тему для карточки без изображения: внешняя и внутренняя
   * тени и CSS-переменная рамки по-прежнему используют `background` и тёмный цвет.
   */
  it('uses the project background and dark inner shadow in the dark theme without an image', () => {
    const { container } = render(
      <MemoryRouter>
        <Project {...projectProps} img="" />
      </MemoryRouter>,
    );

    const item = container.querySelector<HTMLElement>('.project');
    expect(item).toHaveStyle({ display: 'flex' });
    expect(item?.style.boxShadow).toContain(projectProps.background);
    expect(item?.style.getPropertyValue('--project-border-color')).toBe(projectProps.background);

    const link = container.querySelector<HTMLElement>('a');
    expect(link?.style.boxShadow).toContain(INNER_SHADOW_COLOR_DARK);
  });

  /**
   * Проверяет, что тени карточки обновляются при переключении темы
   * без размонтирования: цвета вычисляются из текущей темы, а не
   * синхронизируются разовым эффектом.
   */
  it('updates shadow colors when the theme changes without a remount', () => {
    const { container } = render(
      <MemoryRouter>
        <Project {...projectProps} />
      </MemoryRouter>,
    );

    const item = container.querySelector<HTMLElement>('.project');
    expect(item?.style.boxShadow).toContain(projectProps.background);

    act(() => {
      useDarkModeStore.setState({ darkMode: 'light' });
    });

    expect(item?.style.boxShadow).toContain('black');
    expect(item?.style.boxShadow).not.toContain(projectProps.background);

    act(() => {
      useDarkModeStore.setState({ darkMode: 'dark' });
    });

    expect(item?.style.boxShadow).toContain(projectProps.background);
  });
});
