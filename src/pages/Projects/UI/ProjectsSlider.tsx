import { useEffect, useState, type FocusEvent } from 'react';

import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import type { ProjectItem } from '@/shared/types';

import { getSlideAnnouncement, normalizePosition } from '../model/lib';
import Project from './Project';

import './ProjectsSlider.css';

/** Длительность анимации перехода между слайдами (мс). Должна совпадать с CSS. */
const SLIDE_DURATION = 500;

/** Интервал автоматической прокрутки на следующий слайд (мс). */
const AUTOPLAY_INTERVAL = 5000;

/**
 * Радиус окна карточек вокруг текущего слайда. Видимыми остаются три карточки
 * (±1), ещё по одной с каждой стороны держим скрытыми (`inert`), чтобы соседняя
 * карточка въезжала в кадр без монтирования в момент анимации.
 */
const WINDOW_RADIUS = 2;

/**
 * Максимальное смещение за один переход, которое анимируется сдвигом ленты.
 * Более далёкий переход по точке выполняется мгновенно, чтобы в DOM не держать
 * промежуточные карточки.
 */
const MAX_ANIMATED_DISTANCE = 1;

/**
 * Пропсы слайдера проектов.
 */
export interface ProjectsSliderProps {
  readonly projects: readonly ProjectItem[];
  /** Доступное имя слайдера — обычно заголовок секции («PROJECTS»). */
  readonly label: string;
}

/**
 * Слайдер проектов в одну строку с бесконечной прокруткой.
 *
 * В DOM рендерится только окно из `2 * WINDOW_RADIUS + 1` карточек вокруг
 * текущей позиции: три видимые (текущая и соседние) и по одной скрытой
 * (`aria-hidden` + `inert`) с каждой стороны для плавного въезда при сдвиге.
 * Позиция хранится как целое число шагов и не ограничена длиной списка, поэтому
 * после последнего проекта идут первые, а перед первым — последние. Соседние
 * переходы анимируются сдвигом карточек, далёкий переход по точке — мгновенно.
 * Внизу находятся точки-индикаторы по числу проектов, а по бокам — кнопки листания.
 *
 * Автопрокрутка учитывает системную настройку `prefers-reduced-motion`: при
 * включённом «уменьшить движение» она не запускается, а переходы между слайдами
 * становятся мгновенными. Пользователь может остановить и снова включить
 * автопрокрутку кнопкой «Pause/Play slideshow» (WCAG 2.2.2).
 *
 * Доступность: слайдер размечен как именованный лендмарк нативным `<section>`
 * (неявная роль `region` благодаря `aria-label`) с `aria-roledescription="carousel"`,
 * а смена слайда при ручном листании объявляется скринридеру через live-регион
 * (`role="status"`). Автоматические переходы намеренно не озвучиваются — иначе
 * новый проект читался бы каждые `AUTOPLAY_INTERVAL` миллисекунд.
 *
 * @param props.projects - Список проектов для отображения.
 * @param props.label - Доступное имя слайдера (заголовок секции).
 * @returns Элемент слайдера с кнопками, точками и управлением автопрокруткой.
 */
export default function ProjectsSlider({ projects, label }: ProjectsSliderProps) {
  const count = projects.length;
  const [position, setPosition] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [isMoving, setIsMoving] = useState(false);
  // Автопрокрутка остановлена, пока клавиатурный фокус находится на карточке:
  // иначе карточка уедет из-под пользователя прямо во время чтения.
  const [isCardFocused, setIsCardFocused] = useState(false);
  // Явная пауза по кнопке: не сбрасывается при уходе фокуса и ручном листании.
  const [isAutoplayPaused, setIsAutoplayPaused] = useState(false);
  // Текст live-региона: обновляется только при ручном листании, поэтому
  // автопрокрутка не превращается в бесконечное объявление слайдов.
  const [announcement, setAnnouncement] = useState('');
  const prefersReducedMotion = usePrefersReducedMotion();

  const activeIndex = normalizePosition(position, count) - count;
  // Один проект вращать некуда, поэтому автопрокрутка и кнопка паузы не нужны.
  const canAutoplay = count > 1;
  const isAutoplayEnabled = canAutoplay && !prefersReducedMotion && !isAutoplayPaused;
  // При «уменьшить движение» CSS отключает transition, поэтому не ждём
  // SLIDE_DURATION и не блокируем листание на время невидимой анимации.
  const slideDuration = prefersReducedMotion ? 0 : SLIDE_DURATION;

  /**
   * Запускает переход на `delta` слайдов. Соседний переход анимируется и
   * блокирует новые до завершения; далёкий (по точке) применяется мгновенно.
   *
   * @param delta - Смещение в слайдах (положительное — вперёд).
   * @returns `true`, если переход запущен, и `false`, если он проигнорирован.
   */
  const move = (delta: number): boolean => {
    if (isMoving || delta === 0) {
      return false;
    }
    const shouldAnimate = Math.abs(delta) <= MAX_ANIMATED_DISTANCE;
    setAnimate(shouldAnimate);
    setPosition((prev) => prev + delta);
    setIsMoving(shouldAnimate);
    return true;
  };

  /**
   * Переходит к слайду с индексом `index` кратчайшим путём (вперёд или назад)
   * и объявляет его скринридеру через live-регион.
   *
   * @param index - Индекс целевого слайда в списке проектов.
   * @returns {void}
   */
  const goTo = (index: number) => {
    let diff = index - activeIndex;
    if (diff > count / 2) {
      diff -= count;
    } else if (diff < -count / 2) {
      diff += count;
    }
    if (move(diff)) {
      setAnnouncement(getSlideAnnouncement(projects[index], index, count));
    }
  };

  /**
   * Листает ленту на `delta` слайдов по кнопке-стрелке и объявляет новый слайд.
   *
   * @param delta - Смещение в слайдах: `-1` — назад, `1` — вперёд.
   * @returns {void}
   */
  const step = (delta: number) => {
    if (!move(delta)) {
      return;
    }
    const index = normalizePosition(activeIndex + delta, count) - count;
    setAnnouncement(getSlideAnnouncement(projects[index], index, count));
  };

  useEffect(() => {
    if (!isMoving) {
      return;
    }
    const timerId = setTimeout(() => {
      setIsMoving(false);
    }, slideDuration);
    return () => clearTimeout(timerId);
  }, [isMoving, slideDuration]);

  // Автопрокрутка: таймер взводится, когда она включена, слайдер неподвижен
  // и фокус не на карточке. После ухода фокуса с карточек на стрелку (или за
  // пределы слайдера) отсчёт начинается заново с полного интервала.
  useEffect(() => {
    if (!isAutoplayEnabled || isMoving || isCardFocused) {
      return;
    }
    const timerId = setTimeout(() => {
      setAnimate(true);
      setPosition((prev) => prev + 1);
      setIsMoving(true);
    }, AUTOPLAY_INTERVAL);
    return () => clearTimeout(timerId);
  }, [isAutoplayEnabled, isMoving, position, isCardFocused]);

  /**
   * Переключает явную паузу автопрокрутки.
   *
   * @returns {void}
   */
  const toggleAutoplay = () => {
    setIsAutoplayPaused((paused) => !paused);
  };

  /**
   * Обновляет признак «фокус на карточке» при переходе фокуса внутри слайдера.
   * События focus/blur всплывают, поэтому обработчики висят на контейнере.
   *
   * @param event - Событие получения фокуса элементом слайдера.
   * @returns {void}
   */
  const handleFocus = (event: FocusEvent<HTMLElement>) => {
    setIsCardFocused(Boolean((event.target as HTMLElement).closest('.project')));
  };

  /**
   * Сбрасывает признак, когда фокус уходит за пределы слайдера.
   * При переходе между элементами внутри контейнера состояние не трогаем:
   * его обновит следующий handleFocus.
   *
   * @param event - Событие потери фокуса элементом слайдера.
   * @returns {void}
   */
  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsCardFocused(false);
    }
  };

  if (count === 0) {
    return null;
  }

  const slides = Array.from({ length: WINDOW_RADIUS * 2 + 1 }, (_, offsetIndex) => {
    const slideIndex = position - WINDOW_RADIUS + offsetIndex;
    const projectIndex = normalizePosition(slideIndex, count) - count;

    return {
      slideIndex,
      project: projects[projectIndex],
      offset: slideIndex - position,
    };
  });

  return (
    <section
      className="projects-slider"
      aria-roledescription="carousel"
      aria-label={label}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <div className="projects-slider__stage">
        <button
          type="button"
          className="projects-slider__arrow projects-slider__arrow_prev"
          aria-label="Previous project"
          onClick={() => step(-1)}
        >
          ‹
        </button>

        <div className="projects-slider__viewport">
          <ul
            className={`projects-slider__track${animate ? '' : ' projects-slider__track_instant'}`}
          >
            {slides.map(({ slideIndex, project, offset }) => {
              // В tab-порядке и дереве доступности оставляем только карточки,
              // которые сейчас видны: центральную и двух соседних. Остальные
              // получают inert в компоненте Project и пропускаются Tab'ом.
              const isVisible = Math.abs(offset) <= 1;

              return (
                <Project
                  key={slideIndex}
                  title={project.title}
                  img={project.img}
                  id={project.id}
                  background={project.background}
                  ariaHidden={!isVisible}
                  style={{
                    translate: `calc(${offset} * (var(--slide-w) + var(--slide-gap))) 0`,
                  }}
                />
              );
            })}
          </ul>
        </div>

        <button
          type="button"
          className="projects-slider__arrow projects-slider__arrow_next"
          aria-label="Next project"
          onClick={() => step(1)}
        >
          ›
        </button>
      </div>

      <div className="projects-slider__info">
        <p className="projects-slider__info-line">{`Project: ${projects[activeIndex].title}`}</p>
        <p className="projects-slider__info-line projects-slider__stack">
          {`Skills: ${projects[activeIndex].skills}`}
        </p>
      </div>

      {/* Live-регион: озвучивает смену слайда только при ручном листании.
          Автопрокрутку намеренно не объявляем — иначе новый проект читался бы
          каждые AUTOPLAY_INTERVAL миллисекунд. */}
      <p className="projects-slider__announcement" role="status" aria-live="polite">
        {announcement}
      </p>

      <div className="projects-slider__dots">
        {projects.map((project, index) => (
          <button
            key={project.id}
            type="button"
            className={`projects-slider__dot ${index === activeIndex ? 'projects-slider__dot_active' : ''}`}
            aria-label={`Project ${index + 1}: ${project.title}`}
            aria-current={index === activeIndex || undefined}
            onClick={() => goTo(index)}
          />
        ))}
      </div>

      {/* WCAG 2.2.2: у автоматически листающегося слайдера должен быть
          доступный механизм паузы. При reduced motion автоплей не запускается,
          поэтому кнопка не нужна. */}
      {canAutoplay && !prefersReducedMotion && (
        <div className="projects-slider__controls">
          <button
            type="button"
            className="projects-slider__autoplay"
            aria-label={isAutoplayPaused ? 'Play slideshow' : 'Pause slideshow'}
            onClick={toggleAutoplay}
          >
            {isAutoplayPaused ? 'Play' : 'Pause'}
          </button>
        </div>
      )}
    </section>
  );
}
