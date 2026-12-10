import { projects } from '@/shared/constants';
import type { ProjectItem } from '@/shared/types';

import { MOUSE_PARALLAX_SHIFT_REM } from './constants';

/** Индекс проектов по строковому id: поиск не зависит от того, в каком списке лежит проект. */
const PROJECTS_BY_ID = new Map<string, ProjectItem>(
  projects.map((project) => [String(project.id), project]),
);

/**
 * Находит проект или тестовое задание по id из маршрута `/project/:id`.
 *
 * id сравнивается как строка, без приведения через Number: значения вроде `'015'`,
 * `' 15 '` или `'1e1'` не совпадают с существующими id.
 *
 * @param id - Идентификатор из маршрута (строка или undefined).
 * @returns Объект проекта, либо undefined, если проекта с таким id нет.
 */
export const findProjectById = (id: string | undefined): ProjectItem | undefined =>
  id === undefined ? undefined : PROJECTS_BY_ID.get(id);

/**
 * Считает CSS-transform для фонового слоя секции mouse-parallax по позиции курсора.
 *
 * Позиция курсора нормализуется к диапазону [0, 1] по размерам окна и умножается
 * на амплитуду смещения, как в образце: `translate(-(x * 3.125)rem, -(y * 3.125)rem)` —
 * фон движется против курсора. Одно и то же значение применяется ко всем секциям
 * параллакса на странице, поэтому их слои движутся синхронно.
 *
 * @param clientX - Горизонтальная позиция курсора, в пикселях.
 * @param clientY - Вертикальная позиция курсора, в пикселях.
 * @param windowWidth - Ширина окна, в пикселях.
 * @param windowHeight - Высота окна, в пикселях.
 * @param shiftRem - Амплитуда смещения, в rem (по умолчанию 3.125).
 * @returns Значение для CSS-свойства `transform` фонового слоя.
 */
export const getParallaxTransform = (
  clientX: number,
  clientY: number,
  windowWidth: number,
  windowHeight: number,
  shiftRem: number = MOUSE_PARALLAX_SHIFT_REM,
): string => {
  const x = clientX / windowWidth;
  const y = clientY / windowHeight;

  return `translate(-${x * shiftRem}rem, -${y * shiftRem}rem)`;
};
