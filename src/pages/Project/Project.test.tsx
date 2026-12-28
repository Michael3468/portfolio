import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SITE_URL } from '@/shared/constants/seo';
import { setMatchMedia } from '@/test/matchMedia';

import { COVER_IMAGE_SIZES } from './model/constants';
import ProjectPage from './Project';

/**
 * Кнопка навигации для проверки смены проекта без размонтирования страницы.
 *
 * @param props - пропсы компонента.
 * @param props.to - Целевой маршрут.
 * @param props.label - Текст кнопки.
 * @returns {JSX.Element} Кнопка, меняющая маршрут через `useNavigate`.
 */
function NavigateButton({ to, label }: { readonly to: string; readonly label: string }) {
  const navigate = useNavigate();

  return (
    <button type="button" onClick={() => navigate(to)}>
      {label}
    </button>
  );
}

/**
 * Тесты страницы проекта.
 *
 * Проверяют рендер деталей проекта для существующего id, ссылки на GitHub
 * и живое демо, отзывчивую обложку с анимацией появления и mouse-parallax
 * слоя-обложки.
 */
describe('Project page', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.head.replaceChildren();
    document.title = '';
  });

  /**
   * Проверяет, что для существующего id страница отображает
   * заголовок проекта и список его навыков.
   */
  it('renders the project details for an existing id', () => {
    render(
      <MemoryRouter initialEntries={['/project/15']}>
        <Routes>
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'React Landing' })).toBeInTheDocument();
    expect(screen.getByText(/Skills: React, TailwindCSS, Vite/i)).toBeInTheDocument();
  });

  /**
   * Проверяет, что на странице присутствуют ссылки «GitHub» и «Live Demo»
   * с корректными значениями атрибута href и без дублирования доступного имени.
   */
  it('renders the GitHub and Live Demo links with unique accessible names', () => {
    render(
      <MemoryRouter initialEntries={['/project/15']}>
        <Routes>
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const gitHubLink = screen.getByRole('link', { name: 'GitHub' });
    expect(gitHubLink).toHaveAttribute('href', 'https://github.com/Michael3468/bank-modern');
    expect(gitHubLink).toHaveAccessibleName('GitHub');

    const liveDemoLink = screen.getByRole('link', { name: 'Live Demo' });
    expect(liveDemoLink).toHaveAttribute('href', 'https://bank-modern-rhccoder.vercel.app/');
    expect(liveDemoLink).toHaveAccessibleName('Live Demo');

    // Иконки кнопок декоративны: отдельных изображений в дереве доступности нет.
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  /**
   * Проверяет, что обложка — декоративное изображение-слой mouse-parallax
   * (скрыто от вспомогательных технологий, без `role="img"`), которое через
   * `srcset` предлагает уменьшенную (800w) и полную (1200w) версии обложки,
   * чтобы браузер выбрал подходящий файл по ширине экрана.
   */
  it('renders the cover as a decorative responsive image with srcset', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/project/15']}>
        <Routes>
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const cover = container.querySelector('.mouse-parallax-bg');
    expect(cover).toBeInstanceOf(HTMLImageElement);
    expect(cover).toHaveAttribute('alt', '');
    expect(cover).toHaveAttribute('aria-hidden', 'true');
    expect(cover).not.toHaveAttribute('role');
    expect(cover).not.toHaveAttribute('aria-label');
    expect(cover).toHaveAttribute('sizes', COVER_IMAGE_SIZES);
    expect(cover?.getAttribute('src')).toContain('15-big.webp');

    const srcset = cover?.getAttribute('srcset') ?? '';
    expect(srcset).toContain('15-big-sm.webp 800w');
    expect(srcset).toContain('15-big.webp 1200w');

    // Декоративная обложка не появляется в дереве доступности как image.
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  /**
   * Проверяет, что после загрузки изображения-обложки контейнеру добавляется
   * класс анимации появления `project-details__container__loaded`.
   */
  it('adds the loaded class to the cover container after the cover image loads', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/project/15']}>
        <Routes>
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const cover = container.querySelector('.mouse-parallax-bg');
    expect(cover).not.toBeNull();
    expect(container.querySelector('.project-details__container')).not.toHaveClass(
      'project-details__container__loaded',
    );

    fireEvent.load(cover as HTMLImageElement);

    expect(container.querySelector('.project-details__container')).toHaveClass(
      'project-details__container__loaded',
    );
  });

  /**
   * Проверяет, что при движении мыши фоновый слой секции mouse-parallax
   * сдвигается против курсора: в центре окна — на 1.5625rem по каждой оси,
   * в правом нижнем углу — на все 3.125rem (как в образце).
   */
  it('moves the parallax background against the cursor on mousemove', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/project/15']}>
        <Routes>
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const parallaxBg = container.querySelector('.mouse-parallax-bg') as HTMLElement;
    expect(parallaxBg).not.toBeNull();

    // jsdom: окно 1024x768, центр — 512x384 → смещение 1.5625rem.
    fireEvent.mouseMove(window, { clientX: 512, clientY: 384 });
    expect(parallaxBg.style.transform).toBe('translate(-1.5625rem, -1.5625rem)');

    // Правый нижний угол — максимальное смещение 3.125rem.
    fireEvent.mouseMove(window, { clientX: 1024, clientY: 768 });
    expect(parallaxBg.style.transform).toBe('translate(-3.125rem, -3.125rem)');
  });

  /**
   * Проверяет, что при размонтировании страницы обработчик mousemove
   * снимается с window.
   */
  it('removes the mousemove listener on unmount', () => {
    const removeSpy = vi.spyOn(window, 'removeEventListener');

    const { unmount } = render(
      <MemoryRouter initialEntries={['/project/15']}>
        <Routes>
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </MemoryRouter>,
    );
    unmount();

    expect(removeSpy).toHaveBeenCalledWith('mousemove', expect.any(Function));
  });

  /**
   * Проверяет, что при включённом `prefers-reduced-motion: reduce`
   * параллакс не подписывается на движение мыши — фон остаётся статичным.
   */
  it('does not subscribe to mousemove when prefers-reduced-motion is set', () => {
    setMatchMedia(true);

    const addSpy = vi.spyOn(window, 'addEventListener');

    render(
      <MemoryRouter initialEntries={['/project/15']}>
        <Routes>
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(addSpy).not.toHaveBeenCalledWith('mousemove', expect.any(Function));
  });

  /**
   * Проверяет, что при смене системной настройки «уменьшить движение» без
   * перезагрузки параллакс отключается, а при её выключении снова включается.
   */
  it('toggles parallax when prefers-reduced-motion changes without a remount', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/project/15']}>
        <Routes>
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const parallaxBg = container.querySelector('.mouse-parallax-bg') as HTMLElement;
    fireEvent.mouseMove(window, { clientX: 1024, clientY: 768 });
    expect(parallaxBg.style.transform).toBe('translate(-3.125rem, -3.125rem)');

    act(() => setMatchMedia(true));
    expect(parallaxBg.style.transform).toBe('');
    fireEvent.mouseMove(window, { clientX: 512, clientY: 384 });
    expect(parallaxBg.style.transform).toBe('');

    act(() => setMatchMedia(false));
    fireEvent.mouseMove(window, { clientX: 1024, clientY: 768 });
    expect(parallaxBg.style.transform).toBe('translate(-3.125rem, -3.125rem)');
  });

  /**
   * Проверяет, что для несуществующего id страница показывает
   * сообщение «Project not found» и ссылку на главную, а не пустой экран.
   */
  it('renders the not-found message when the project does not exist', () => {
    render(
      <MemoryRouter initialEntries={['/project/999']}>
        <Routes>
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: '404' })).toBeInTheDocument();
    expect(screen.getByText('Project not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
  });

  /**
   * Проверяет клиентские метаданные существующего проекта: заголовок документа,
   * canonical-ссылку, описание с навыками проекта и JSON-LD CreativeWork/BreadcrumbList.
   */
  it('sets the document metadata for an existing project', () => {
    render(
      <MemoryRouter initialEntries={['/project/15']}>
        <Routes>
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(document.title).toBe('React Landing — Portfolio');
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${SITE_URL}/project/15`,
    );
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      'Skills: React, TailwindCSS, Vite',
    );
    expect(document.querySelector('meta[property="og:type"]')).toHaveAttribute(
      'content',
      'article',
    );

    const jsonLd = JSON.parse(
      document.querySelector('script[type="application/ld+json"]')?.textContent ?? '',
    ) as { readonly '@graph': readonly { readonly '@type': string }[] };
    expect(jsonLd['@graph'].map((node) => node['@type'])).toEqual(
      expect.arrayContaining(['CreativeWork', 'BreadcrumbList']),
    );
  });

  /**
   * Проверяет метаданные несуществующего проекта: заголовок «Project not found»
   * и запрет индексации страницы.
   */
  it('sets the not-found metadata with noindex for a missing project', () => {
    render(
      <MemoryRouter initialEntries={['/project/999']}>
        <Routes>
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(document.title).toBe('Project not found — Portfolio');
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    );
  });

  /**
   * Проверяет смену id проекта без размонтирования страницы: состояние загрузки
   * обложки сбрасывается, класс появления снимается, `src`/`srcset` обновляются
   * на изображения нового проекта, а после его загрузки класс возвращается.
   */
  it('resets the loaded state and updates the responsive cover when the project id changes', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/project/15']}>
        <NavigateButton to="/project/14" label="next project" />
        <Routes>
          <Route path="/project/:id" element={<ProjectPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const cover = container.querySelector('.mouse-parallax-bg') as HTMLImageElement;
    fireEvent.load(cover);
    expect(container.querySelector('.project-details__container')).toHaveClass(
      'project-details__container__loaded',
    );

    fireEvent.click(screen.getByRole('button', { name: 'next project' }));

    expect(container.querySelector('.project-details__container')).not.toHaveClass(
      'project-details__container__loaded',
    );

    const updatedCover = container.querySelector('.mouse-parallax-bg') as HTMLImageElement;
    expect(updatedCover.getAttribute('src')).toContain('14-big.webp');
    expect(updatedCover.getAttribute('srcset')).toContain('14-big-sm.webp 800w');
    expect(updatedCover.getAttribute('srcset')).toContain('14-big.webp 1200w');

    fireEvent.load(updatedCover);
    expect(container.querySelector('.project-details__container')).toHaveClass(
      'project-details__container__loaded',
    );
  });
});
