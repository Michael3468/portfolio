import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';

import gitHubIcon from '@/assets/icons/gitHub-black.svg';
import liveDemo from '@/assets/icons/live-demo-icon.svg';
import { ButtonIconWithLink } from '@/components';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { NotFound } from '@/pages/NotFound';
import { PROJECT_NOT_FOUND_PAGE, SITE_NAME } from '@/shared/constants/seo';
import { buildProjectJsonLd } from '@/shared/lib';

import {
  BUTTON_GRADIENT,
  COVER_IMAGE_LARGE_WIDTH,
  COVER_IMAGE_SIZES,
  COVER_IMAGE_SMALL_WIDTH,
} from './model/constants';
import { findProjectById, getParallaxTransform } from './model/lib';

import './styles.css';

/**
 * Компонент страницы отдельного проекта.
 *
 * Извлекает идентификатор проекта из параметров маршрута (`id`),
 * находит проект по идентификатору и отображает его детали:
 * название, навыки, обложку и ссылки на GitHub и Live Demo.
 *
 * Обложка проекта — секция mouse-parallax: слой-изображение (`mouse-parallax-bg`)
 * с `srcset` из уменьшенной и полной версий сдвигается против движения курсора
 * мыши на величину до 3.125rem. После загрузки обложки контейнер проявляется.
 *
 * @returns {JSX.Element} Разметка страницы с деталями проекта.
 */
export default function Project() {
  const { id } = useParams();
  const prefersReducedMotion = usePrefersReducedMotion();

  /**
   * Id проекта, чья обложка уже загружена (по данным `projects`, не из URL).
   *
   * Храним именно id, а не булев флаг: при переходе между проектами компонент
   * не размонтируется, и сравнение с id текущего проекта автоматически сбрасывает
   * состояние загрузки без setState в эффекте.
   */
  const [loadedProjectId, setLoadedProjectId] = useState<number | null>(null);

  /**
   * Ссылки на слои-обложки всех секций mouse-parallax на странице.
   *
   * Индексы массива позволяют поддерживать несколько секций параллакса:
   * каждая секция сохраняет свой DOM-узел через callback ref.
   */
  const parallaxBgRefs = useRef<Array<HTMLImageElement | null>>([]);

  /**
   * Подписка на движение мыши для параллакса фоновых слоёв.
   *
   * Один обработчик на `window` двигает все секции параллакса синхронно,
   * как в образце: `translate(-(x * 3.125)rem, -(y * 3.125)rem)`. Подписка снимается
   * при размонтировании компонента. При `prefers-reduced-motion: reduce`
   * параллакс не включается, а при смене системной настройки без перезагрузки
   * эффект перезапускается через `usePrefersReducedMotion`.
   */
  useEffect(() => {
    // Пользователь просил уменьшить анимацию — оставляем фон статичным.
    if (prefersReducedMotion) return;

    const layers = parallaxBgRefs.current.filter(
      (layer): layer is HTMLImageElement => layer !== null,
    );
    if (layers.length === 0) return;

    /**
     * Сдвигает слои-обложки против движения курсора.
     *
     * @param event - Событие движения мыши.
     * @returns {void}
     */
    const handleMouseMove = (event: MouseEvent) => {
      const transform = getParallaxTransform(
        event.clientX,
        event.clientY,
        window.innerWidth,
        window.innerHeight,
      );

      layers.forEach((layer) => {
        layer.style.transform = transform;
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      layers.forEach((layer) => {
        layer.style.transform = '';
      });
    };
  }, [prefersReducedMotion]);

  const project = findProjectById(id);

  useDocumentMeta(
    project
      ? {
          title: `${project.title} — ${SITE_NAME}`,
          description: `Skills: ${project.skills}`,
          path: `/project/${project.id}`,
          ogType: 'article',
          jsonLd: buildProjectJsonLd(project),
        }
      : {
          title: PROJECT_NOT_FOUND_PAGE.title,
          description: PROJECT_NOT_FOUND_PAGE.description,
          path: '/',
          noindex: true,
          canonical: false,
        },
  );

  if (!project) {
    return <NotFound message="Project not found" />;
  }

  // Класс появления навешивается только когда загружена обложка именно
  // текущего проекта — переход на другой проект снимает его автоматически.
  const imgLoaded = loadedProjectId === project.id;

  return (
    <main className="section">
      <div className="container">
        <div className="project-details">
          <h1 className="title-1 main-text-shadow">{project.title}</h1>

          <div className="project-details__desc text-shadow">
            <p>{`Skills: ${project.skills}`}</p>
          </div>

          <div
            className={`project-details__container ${
              imgLoaded ? 'project-details__container__loaded' : ''
            }`}
            style={{
              background: `${project.background}`,
            }}
          >
            {/* Секция mouse-parallax: слой-обложка с `srcset` из уменьшенной и
                полной версий — браузер сам выбирает подходящий по ширине файл.
                Обложка декоративна: название уже озвучено в <h1>, поэтому изображение
                скрыто от вспомогательных технологий. */}
            <div className="mouse-parallax">
              <img
                ref={(element) => {
                  parallaxBgRefs.current[0] = element;
                }}
                className="mouse-parallax-bg"
                srcSet={`${project.bigImgSmall} ${COVER_IMAGE_SMALL_WIDTH}w, ${project.bigImg} ${COVER_IMAGE_LARGE_WIDTH}w`}
                sizes={COVER_IMAGE_SIZES}
                src={project.bigImg}
                alt=""
                aria-hidden="true"
                onLoad={() => setLoadedProjectId(project.id)}
              />
            </div>
          </div>

          <div>
            <ButtonIconWithLink
              link={project.gitHubLink}
              buttonText="GitHub"
              img={gitHubIcon}
              backgroundColor={BUTTON_GRADIENT}
              style={{ marginBottom: '0.625rem' }}
            />

            <ButtonIconWithLink
              link={project.liveDemo}
              buttonText="Live Demo"
              img={liveDemo}
              backgroundColor={BUTTON_GRADIENT}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
