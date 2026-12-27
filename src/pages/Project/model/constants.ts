export const BUTTON_GRADIENT = 'linear-gradient(to bottom, rgb(255, 255, 255), rgba(0, 0, 0, 0.5))';

/** Амплитуда смещения фона секции mouse-parallax за курсором, в rem. */
export const MOUSE_PARALLAX_SHIFT_REM = 3.125;

/** Ширина уменьшенной версии обложки проекта в `srcset`, px. */
export const COVER_IMAGE_SMALL_WIDTH = 800;

/** Ширина полной версии обложки проекта в `srcset`, px. */
export const COVER_IMAGE_LARGE_WIDTH = 1200;

/**
 * Подсказка `sizes` для выбора версии обложки: на узких экранах слой-обложка
 * занимает ширину окна, на широких — 110% контента страницы проекта (до 56.71875rem).
 */
export const COVER_IMAGE_SIZES = '(max-width: 55.9375rem) 100vw, 56.71875rem';
