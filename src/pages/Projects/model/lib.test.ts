import { describe, expect, it } from 'vitest';

import type { ProjectItem } from '@/shared/types';

import { getSlideAnnouncement, normalizePosition } from './lib';

/** Длина одного списка в тестах: три проекта, диапазон основной копии `[3, 6)`. */
const COUNT = 3;

/**
 * Группа тестов для функции `normalizePosition`.
 * Проверяет нормализацию позиции ленты слайдера на границах: отрицательные
 * значения, значения ≥ длины списка, циклический переход и сохранение слайда.
 */
describe('normalizePosition', () => {
  /**
   * Позиция внутри основной копии не меняется.
   */
  it('оставляет позицию внутри основной копии без изменений', () => {
    expect(normalizePosition(3, COUNT)).toBe(3);
    expect(normalizePosition(4, COUNT)).toBe(4);
    expect(normalizePosition(5, COUNT)).toBe(5);
  });

  /**
   * Ноль и значение, ровно равное длине списка, ведут в начало основной копии.
   */
  it('приводит ноль и значение, равное длине, к началу основной копии', () => {
    expect(normalizePosition(0, COUNT)).toBe(COUNT);
    expect(normalizePosition(COUNT, COUNT)).toBe(COUNT);
  });

  /**
   * Значение, равное удвоенной длине, и значения за правой границей переносятся назад.
   */
  it('переносит значения за правой границей к эквивалентному слайду', () => {
    expect(normalizePosition(2 * COUNT, COUNT)).toBe(COUNT);
    expect(normalizePosition(2 * COUNT + 1, COUNT)).toBe(COUNT + 1);
    expect(normalizePosition(100, COUNT)).toBe(COUNT + 1);
  });

  /**
   * Отрицательные позиции нормализуются по кругу (первый слайд идёт после последнего).
   */
  it('нормализует отрицательные позиции по кругу', () => {
    expect(normalizePosition(-1, COUNT)).toBe(COUNT + 2);
    expect(normalizePosition(-2, COUNT)).toBe(COUNT + 1);
    expect(normalizePosition(-3, COUNT)).toBe(COUNT);
    expect(normalizePosition(-4, COUNT)).toBe(COUNT + 2);
  });

  /**
   * Для любого входа результат лежит в основной копии и указывает на тот же слайд.
   */
  it('возвращает позицию в диапазоне [count, 2 * count) с тем же слайдом', () => {
    const slideIndex = (position: number) => (((position - COUNT) % COUNT) + COUNT) % COUNT;

    for (const position of [-10, -1, 0, 1, 2, 3, 4, 5, 6, 7, 100]) {
      const normalized = normalizePosition(position, COUNT);

      expect(normalized).toBeGreaterThanOrEqual(COUNT);
      expect(normalized).toBeLessThan(2 * COUNT);
      expect(slideIndex(normalized)).toBe(slideIndex(position));
    }
  });

  /**
   * Эквивалентные позиции (например, -1 и 2 — последний слайд) дают один результат.
   */
  it('сохраняет тот же слайд при циклическом сдвиге', () => {
    expect(normalizePosition(-1, COUNT)).toBe(normalizePosition(COUNT - 1, COUNT));
    expect(normalizePosition(COUNT + 2, COUNT)).toBe(normalizePosition(COUNT - 1, COUNT));
  });

  /**
   * Нецелые значения не округляются, а `NaN` остаётся `NaN`.
   */
  it('не округляет нецелые значения и сохраняет NaN', () => {
    expect(normalizePosition(4.5, COUNT)).toBe(4.5);
    expect(Number.isNaN(normalizePosition(Number.NaN, COUNT))).toBe(true);
  });

  /**
   * Пустой список не нормализуется (деление по модулю на ноль даёт `NaN`);
   * сам слайдер при этом не рендерится, поэтому функция не вызывается с нулём.
   */
  it('возвращает NaN для пустого списка', () => {
    expect(Number.isNaN(normalizePosition(0, 0))).toBe(true);
  });
});

/**
 * Группа тестов для функции `getSlideAnnouncement`.
 * Проверяет текст, который live-регион слайдера передаёт скринридеру.
 */
describe('getSlideAnnouncement', () => {
  /** Минимальный проект: для объявления нужны только название и навыки. */
  const project = { title: 'Beta', skills: 'Vue, Pinia' } as unknown as ProjectItem;

  /**
   * Объявление содержит номер слайда с единицы, общее число слайдов,
   * название проекта и его стек навыков.
   */
  it('собирает позицию, название проекта и стек навыков', () => {
    expect(getSlideAnnouncement(project, 1, 3)).toBe('Slide 2 of 3: Beta. Skills: Vue, Pinia');
    expect(getSlideAnnouncement(project, 0, 1)).toBe('Slide 1 of 1: Beta. Skills: Vue, Pinia');
  });
});
