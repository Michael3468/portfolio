import { describe, expect, it } from 'vitest';

import {
  BUTTON_GRADIENT,
  COVER_IMAGE_LARGE_WIDTH,
  COVER_IMAGE_SIZES,
  COVER_IMAGE_SMALL_WIDTH,
  MOUSE_PARALLAX_SHIFT_REM,
} from './constants';

/**
 * Набор тестов для констант страницы проекта.
 * Проверяет градиент кнопок GitHub и Live Demo, амплитуду смещения фона
 * секции mouse-parallax и параметры отзывчивой обложки для `srcset`.
 */
describe('BUTTON_GRADIENT', () => {
  /**
   * Проверяет, что градиент кнопок определён как вертикальный
   * переход от белого к полупрозрачному чёрному цвету.
   */
  it('is a linear gradient from white to semi-transparent black', () => {
    expect(BUTTON_GRADIENT).toBe(
      'linear-gradient(to bottom, rgb(255, 255, 255), rgba(0, 0, 0, 0.5))',
    );
  });
});

/**
 * Набор тестов для константы `MOUSE_PARALLAX_SHIFT_REM`.
 * Проверяет амплитуду смещения фона секции mouse-parallax.
 */
describe('MOUSE_PARALLAX_SHIFT_REM', () => {
  /**
   * Проверяет, что амплитуда смещения фона за курсором равна 3.125rem
   * (эквивалент 50px), как в образце mouse-parallax.
   */
  it('is 3.125 rem', () => {
    expect(MOUSE_PARALLAX_SHIFT_REM).toBe(3.125);
  });
});

/**
 * Набор тестов для ширины уменьшенной версии обложки в `srcset`.
 * Проверяет соответствие файлу, который создаёт `scripts/optimize-images.sh`.
 */
describe('COVER_IMAGE_SMALL_WIDTH', () => {
  /**
   * Проверяет, что уменьшенная обложка имеет ширину 800px.
   */
  it('is 800 px', () => {
    expect(COVER_IMAGE_SMALL_WIDTH).toBe(800);
  });
});

/**
 * Набор тестов для ширины полной версии обложки в `srcset`.
 * Проверяет соответствие файлу, который создаёт `scripts/optimize-images.sh`.
 */
describe('COVER_IMAGE_LARGE_WIDTH', () => {
  /**
   * Проверяет, что полная обложка имеет ширину 1200px.
   */
  it('is 1200 px', () => {
    expect(COVER_IMAGE_LARGE_WIDTH).toBe(1200);
  });
});

/**
 * Набор тестов для подсказки `sizes` обложки.
 * Проверяет выбор ширины окна на узких экранах и ширины слоя на широких.
 */
describe('COVER_IMAGE_SIZES', () => {
  /**
   * Проверяет строку `sizes`: до 55.9375rem — 100vw, дальше — 56.71875rem.
   */
  it('uses the viewport width on narrow screens and the layer width on wide ones', () => {
    expect(COVER_IMAGE_SIZES).toBe('(max-width: 55.9375rem) 100vw, 56.71875rem');
  });
});
