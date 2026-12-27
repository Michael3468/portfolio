import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ProjectItem } from '@/shared/types';
import { setMatchMedia } from '@/test/matchMedia';

import ProjectsSlider from './ProjectsSlider';

const SLIDE_DURATION = 500;
const AUTOPLAY_INTERVAL = 5000;
const SLIDER_LABEL = 'PROJECTS';

const makeProject = (id: number, title: string, skills: string) =>
  ({
    id,
    title,
    skills,
    section: 'projects',
    img: '',
    bigImg: '',
    bigImgSmall: '',
    background: '#000000',
    gitHubLink: '',
    liveDemo: '',
  }) as unknown as ProjectItem;

const projects = [
  makeProject(1, 'Alpha', 'React, Vite'),
  makeProject(2, 'Beta', 'Vue, Pinia'),
  makeProject(3, 'Gamma', 'Node.js, Express'),
];

const renderSlider = () =>
  render(
    <MemoryRouter>
      <ProjectsSlider projects={projects} label={SLIDER_LABEL} />
    </MemoryRouter>,
  );

/**
 * Тесты слайдера проектов: точки-индикаторы, листание в обе стороны
 * и зацикливание ленты.
 */
describe('ProjectsSlider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /**
   * Проверяет, что под слайдером есть точка на каждый проект и первая точка активна.
   */
  it('renders a dot per project with the first one active', () => {
    renderSlider();

    const dots = screen.getAllByRole('button', { name: /^Project \d/ });
    expect(dots).toHaveLength(projects.length);
    expect(dots[0]).toHaveAttribute('aria-current', 'true');
    expect(dots[1]).not.toHaveAttribute('aria-current');
  });

  /**
   * Проверяет, что в DOM рендерится только окно из пяти карточек (три видимых
   * и две скрытые для плавного въезда), а не список проектов, повторённый трижды.
   * В tab-порядке и дереве доступности остаются только три видимые карточки,
   * скрытые карточки окна получают inert и tabindex="-1".
   */
  it('renders a window of five cards and keeps only the three visible ones in the tab order', () => {
    const { container } = renderSlider();

    expect(container.querySelectorAll('.project')).toHaveLength(5);
    expect(container.querySelectorAll('.project[aria-hidden="true"]')).toHaveLength(2);

    const visibleCards = container.querySelectorAll('.project:not([aria-hidden="true"])');
    expect(visibleCards).toHaveLength(3);
    visibleCards.forEach((card) => {
      expect(card).not.toHaveAttribute('inert');
      expect(card.querySelector('a')).not.toHaveAttribute('tabindex');
    });

    const hiddenCards = container.querySelectorAll('.project[aria-hidden="true"]');
    hiddenCards.forEach((card) => {
      expect(card).toHaveAttribute('inert');
      expect(card.querySelector('a')).toHaveAttribute('tabindex', '-1');
    });
  });

  /**
   * Проверяет, что после перехода видимыми становятся следующие три карточки:
   * набор доступных элементов смещается вместе с лентой.
   */
  it('moves the tabbable set together with the visible slides', () => {
    const { container } = renderSlider();

    const visibleHrefs = () =>
      Array.from(container.querySelectorAll('.project:not([aria-hidden="true"]) a')).map((link) =>
        link.getAttribute('href'),
      );

    // В начале в центре Alpha, слева Gamma (последняя карточка в ленте), справа Beta.
    expect(visibleHrefs()).toEqual(['/project/3', '/project/1', '/project/2']);

    fireEvent.click(screen.getByRole('button', { name: 'Next project' }));
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });

    expect(visibleHrefs()).toEqual(['/project/1', '/project/2', '/project/3']);
    expect(container.querySelectorAll('.project')).toHaveLength(5);
  });

  /**
   * Проверяет, что автопрокрутка останавливается, пока фокус находится на карточке,
   * и возобновляется после перехода фокуса на стрелку.
   */
  it('pauses autoplay while a project card is focused and resumes on an arrow', () => {
    renderSlider();
    const dots = () => screen.getAllByRole('button', { name: /^Project \d/ });

    fireEvent.focusIn(screen.getByRole('link', { name: /Alpha/ }));

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(dots()[0]).toHaveAttribute('aria-current', 'true');

    fireEvent.focusIn(screen.getByRole('button', { name: 'Next project' }));

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(dots()[1]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что кнопка «Next project» переводит активную точку вперёд.
   */
  it('moves to the next project on the next button click', () => {
    renderSlider();

    fireEvent.click(screen.getByRole('button', { name: 'Next project' }));
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });

    const dots = screen.getAllByRole('button', { name: /^Project \d/ });
    expect(dots[1]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что с первого проекта «Предыдущий» ведёт к последнему, а с последнего
   * «Следующий» — к первому (бесконечная прокрутка в обе стороны).
   */
  it('wraps around from the first to the last and from the last to the first project', () => {
    renderSlider();
    const dots = () => screen.getAllByRole('button', { name: /^Project \d/ });
    const prev = screen.getByRole('button', { name: 'Previous project' });
    const next = screen.getByRole('button', { name: 'Next project' });

    fireEvent.click(prev);
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });
    expect(dots()[2]).toHaveAttribute('aria-current', 'true');

    fireEvent.click(next);
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });
    expect(dots()[0]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что под слайдами выводится стек (skills) проекта, который сейчас в центре,
   * и что он меняется при переходе к другому проекту.
   */
  it('shows the skills of the centered project under the slides', () => {
    renderSlider();

    expect(screen.getByText('Project: Alpha')).toBeInTheDocument();
    expect(screen.getByText('Skills: React, Vite')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Project 2: Beta' }));
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });

    expect(screen.getByText('Project: Beta')).toBeInTheDocument();
    expect(screen.getByText('Skills: Vue, Pinia')).toBeInTheDocument();
  });

  /**
   * Проверяет, что слайдер размечен как именованный лендмарк-карусель:
   * нативный `<section>` (неявная роль `region` при наличии `aria-label`)
   * с доступным именем секции и `aria-roledescription="carousel"`.
   */
  it('exposes the slider as a named carousel region', () => {
    renderSlider();

    const region = screen.getByRole('region', { name: SLIDER_LABEL });
    expect(region.tagName).toBe('SECTION');
    expect(region).toHaveClass('projects-slider');
    expect(region).toHaveAttribute('aria-roledescription', 'carousel');
  });

  /**
   * Проверяет, что ручное листание стрелками объявляется через live-регион:
   * текст содержит позицию, проект и стек навыков нового слайда.
   */
  it('announces the new slide after manual arrow navigation', () => {
    renderSlider();
    const status = screen.getByRole('status');

    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveTextContent('');

    fireEvent.click(screen.getByRole('button', { name: 'Next project' }));
    expect(status).toHaveTextContent('Slide 2 of 3: Beta. Skills: Vue, Pinia');
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Previous project' }));
    expect(status).toHaveTextContent('Slide 1 of 3: Alpha. Skills: React, Vite');
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });

    // Назад с первого слайда — по кругу на последний.
    fireEvent.click(screen.getByRole('button', { name: 'Previous project' }));
    expect(status).toHaveTextContent('Slide 3 of 3: Gamma. Skills: Node.js, Express');
  });

  /**
   * Проверяет, что клик по точке объявляет выбранный слайд.
   */
  it('announces the slide chosen by a dot', () => {
    renderSlider();

    fireEvent.click(screen.getByRole('button', { name: 'Project 3: Gamma' }));

    expect(screen.getByRole('status')).toHaveTextContent(
      'Slide 3 of 3: Gamma. Skills: Node.js, Express',
    );
  });

  /**
   * Проверяет, что автопрокрутка меняет слайд молча: live-регион остаётся пустым,
   * иначе скринридер объявлял бы новый проект каждые 5 секунд.
   */
  it('does not announce slides changed by autoplay', () => {
    renderSlider();

    act(() => {
      vi.advanceTimersByTime(AUTOPLAY_INTERVAL);
    });
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });

    expect(screen.getByText('Project: Beta')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  /**
   * Проверяет, что проигнорированный переход (клик во время анимации)
   * не объявляется: текст остаётся от первого, реально выполненного перехода.
   */
  it('does not announce transitions ignored during the slide animation', () => {
    renderSlider();
    const next = screen.getByRole('button', { name: 'Next project' });

    fireEvent.click(next);
    fireEvent.click(next);

    expect(screen.getByRole('status')).toHaveTextContent('Slide 2 of 3: Beta. Skills: Vue, Pinia');
  });

  /**
   * Проверяет, что клик по уже активной точке не вызывает объявления.
   */
  it('does not announce a click on the already active dot', () => {
    renderSlider();

    fireEvent.click(screen.getByRole('button', { name: 'Project 1: Alpha' }));

    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  /**
   * Проверяет автопрокрутку: через 5 секунд слайдер переходит на следующий проект,
   * а ручной переход сбрасывает отсчёт.
   */
  it('auto-advances to the next project every 5 seconds', () => {
    renderSlider();
    const dots = () => screen.getAllByRole('button', { name: /^Project \d/ });

    act(() => {
      vi.advanceTimersByTime(4900);
    });
    expect(dots()[0]).toHaveAttribute('aria-current', 'true');

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(dots()[1]).toHaveAttribute('aria-current', 'true');

    // После анимации таймер заново взводится на 5 секунд
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(dots()[2]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что кнопка паузы останавливает автопрокрутку, а кнопка
   * воспроизведения запускает её снова.
   */
  it('pauses autoplay on demand and resumes it with the play button', () => {
    renderSlider();
    const dots = () => screen.getAllByRole('button', { name: /^Project \d/ });

    fireEvent.click(screen.getByRole('button', { name: 'Pause slideshow' }));

    act(() => {
      vi.advanceTimersByTime(15000);
    });
    expect(dots()[0]).toHaveAttribute('aria-current', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Play slideshow' }));
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(dots()[1]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что явная пауза не снимается ручным листанием.
   */
  it('keeps autoplay paused after manual navigation', () => {
    renderSlider();
    const dots = () => screen.getAllByRole('button', { name: /^Project \d/ });

    fireEvent.click(screen.getByRole('button', { name: 'Pause slideshow' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next project' }));
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });
    expect(dots()[1]).toHaveAttribute('aria-current', 'true');

    act(() => {
      vi.advanceTimersByTime(15000);
    });
    expect(dots()[1]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что при `prefers-reduced-motion: reduce` автопрокрутка
   * не запускается и кнопка паузы не показывается, но ручное листание работает.
   */
  it('does not autoplay with reduced motion but keeps manual navigation', () => {
    setMatchMedia(true);
    renderSlider();
    const dots = () => screen.getAllByRole('button', { name: /^Project \d/ });

    expect(screen.queryByRole('button', { name: /slideshow/i })).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(15000);
    });
    expect(dots()[0]).toHaveAttribute('aria-current', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Next project' }));
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(dots()[1]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что для одного проекта автопрокрутка и кнопка паузы не нужны.
   */
  it('does not render the autoplay control for a single project', () => {
    render(
      <MemoryRouter>
        <ProjectsSlider projects={[projects[0]]} label={SLIDER_LABEL} />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('button', { name: /slideshow/i })).not.toBeInTheDocument();
  });

  /**
   * Проверяет, что клик по точке делает активным соответствующий проект.
   */
  it('switches to the project chosen by a dot', () => {
    renderSlider();

    fireEvent.click(screen.getByRole('button', { name: 'Project 3: Gamma' }));
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });

    const dots = screen.getAllByRole('button', { name: /^Project \d/ });
    expect(dots[2]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что переход по далёкой точке не анимируется (в DOM нет промежуточных
   * карточек), а следующий соседний переход снова включает плавный сдвиг.
   */
  it('jumps to a far dot instantly and animates the next adjacent move', () => {
    const fourProjects = [...projects, makeProject(4, 'Delta', 'Svelte')];
    const { container } = render(
      <MemoryRouter>
        <ProjectsSlider projects={fourProjects} label={SLIDER_LABEL} />
      </MemoryRouter>,
    );
    const dots = () => screen.getAllByRole('button', { name: /^Project \d/ });
    const track = () => container.querySelector('.projects-slider__track');

    expect(track()).not.toHaveClass('projects-slider__track_instant');

    // С первого слайда на третий: ближайшее смещение +2, для точки это мгновенный переход.
    fireEvent.click(dots()[2]);

    expect(dots()[2]).toHaveAttribute('aria-current', 'true');
    expect(track()).toHaveClass('projects-slider__track_instant');
    expect(container.querySelectorAll('.project')).toHaveLength(5);
    expect(screen.getByText('Project: Gamma')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next project' }));
    expect(track()).not.toHaveClass('projects-slider__track_instant');

    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });
    expect(dots()[3]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что переходы игнорируются, пока идёт предыдущая анимация:
   * быстрый двойной клик сдвигает ленту только на один слайд.
   */
  it('ignores a new move while the previous slide transition is running', () => {
    renderSlider();
    const next = screen.getByRole('button', { name: 'Next project' });
    const dots = () => screen.getAllByRole('button', { name: /^Project \d/ });

    fireEvent.click(next);
    fireEvent.click(next);

    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });

    expect(dots()[1]).toHaveAttribute('aria-current', 'true');
    expect(dots()[2]).not.toHaveAttribute('aria-current');
  });

  /**
   * Проверяет, что клик по уже активной точке не запускает переход
   * (нулевое смещение игнорируется).
   */
  it('keeps the current project when its active dot is clicked', () => {
    renderSlider();
    const dots = () => screen.getAllByRole('button', { name: /^Project \d/ });

    fireEvent.click(dots()[0]);

    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });

    expect(dots()[0]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что точки выбирают кратчайший путь назад через границу:
   * с последнего проекта клик по первой точке ведёт вперёд через «ноль»,
   * а не прокручивает всю ленту обратно.
   */
  it('takes the shortest path between dots across the boundary', () => {
    renderSlider();
    const dots = () => screen.getAllByRole('button', { name: /^Project \d/ });

    fireEvent.click(dots()[2]);
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });
    expect(dots()[2]).toHaveAttribute('aria-current', 'true');

    fireEvent.click(dots()[0]);
    act(() => {
      vi.advanceTimersByTime(SLIDE_DURATION);
    });
    expect(dots()[0]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что после ухода фокуса за пределы слайдера автопрокрутка
   * возобновляется с полного интервала.
   */
  it('resumes autoplay when focus leaves the slider', () => {
    renderSlider();
    const card = screen.getByRole('link', { name: /Alpha/ });
    const dots = () => screen.getAllByRole('button', { name: /^Project \d/ });

    fireEvent.focusIn(card);
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(dots()[0]).toHaveAttribute('aria-current', 'true');

    fireEvent.focusOut(card, { relatedTarget: document.body });
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(dots()[1]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что перевод фокуса между элементами внутри слайдера не
   * сбрасывает состояние сразу: его обновляет следующий обработчик focus.
   */
  it('keeps focus tracking when focus moves inside the slider', () => {
    renderSlider();
    const card = screen.getByRole('link', { name: /Alpha/ });
    const next = screen.getByRole('button', { name: 'Next project' });
    const dots = () => screen.getAllByRole('button', { name: /^Project \d/ });

    fireEvent.focusIn(card);
    fireEvent.focusOut(card, { relatedTarget: next });
    fireEvent.focusIn(next);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(dots()[1]).toHaveAttribute('aria-current', 'true');
  });

  /**
   * Проверяет, что пустой список проектов не рендерит разметку слайдера.
   */
  it('renders nothing when there are no projects', () => {
    const { container } = render(
      <MemoryRouter>
        <ProjectsSlider projects={[]} label={SLIDER_LABEL} />
      </MemoryRouter>,
    );

    expect(container.firstChild).toBeNull();
  });
});
