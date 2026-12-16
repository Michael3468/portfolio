import type { ProjectItem } from '@/shared/types';

/**
 * Приводит позицию в ленте к диапазону основной копии `[count, 2 * count)`.
 *
 * Формула устойчива к отрицательным позициям и значениям за правой границей:
 * результат всегда лежит в основной копии и соответствует тому же слайду,
 * поэтому мгновенный перенос позиции визуально незаметен.
 *
 * @param position - Текущая позиция в ленте (может быть отрицательной или ≥ 2 * count).
 * @param count - Количество проектов в одном списке (длина основной копии).
 * @returns Позиция в диапазоне `[count, 2 * count)`, соответствующая тому же слайду.
 */
export const normalizePosition = (position: number, count: number): number =>
  count + ((((position - count) % count) + count) % count);

/**
 * Собирает текст объявления о слайде для live-региона слайдера.
 *
 * Позиция в наборе («2 of 5») нужна потому, что слайды не размечены как
 * `group` с `aria-roledescription="slide"`: без неё скринридер не сообщает,
 * где именно в ленте находится пользователь.
 *
 * @param project - Проект активного слайда.
 * @param index - Индекс слайда в списке проектов (с нуля).
 * @param count - Общее количество слайдов в ленте.
 * @returns Текст вида «Slide 2 of 3: Beta. Skills: Vue, Pinia».
 */
export const getSlideAnnouncement = (project: ProjectItem, index: number, count: number): string =>
  `Slide ${index + 1} of ${count}: ${project.title}. Skills: ${project.skills}`;
