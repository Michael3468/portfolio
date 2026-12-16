import { describe, expect, it } from 'vitest';

import { DEFAULT_DURATION, DEFAULT_TRANSITION_TIMES, RUBBER_BAND_KEYFRAMES } from './constants';

/**
 * Тесты констант анимации «rubber band» (`AnimationScale3d`).
 * Проверяют согласованность keyframes и таймингов, нейтральный масштаб на
 * границах анимации и корректность длительности.
 */
describe('AnimationScale3d constants', () => {
  /**
   * Проверяет инвариант из JSDoc констант: число keyframes совпадает с числом
   * значений `times`, иначе framer-motion не сможет сопоставить кадры анимации
   * с прогрессом и часть деформаций потеряется.
   */
  it('keeps keyframes and transition times the same length', () => {
    expect(RUBBER_BAND_KEYFRAMES).toHaveLength(DEFAULT_TRANSITION_TIMES.length);
  });

  /**
   * Проверяет, что анимация начинается и заканчивается нейтральным масштабом,
   * поэтому буква не «залипает» в деформированном состоянии.
   */
  it('starts and ends at the neutral scale', () => {
    expect(RUBBER_BAND_KEYFRAMES[0]).toBe('scale3d(1, 1, 1)');
    expect(RUBBER_BAND_KEYFRAMES[RUBBER_BAND_KEYFRAMES.length - 1]).toBe('scale3d(1, 1, 1)');
  });

  /**
   * Проверяет, что тайминги монотонно возрастают и лежат в диапазоне [0, 1],
   * как того требует поле `times` у framer-motion.
   */
  it('uses ascending transition times within the [0, 1] range', () => {
    DEFAULT_TRANSITION_TIMES.forEach((time, index) => {
      expect(time).toBeGreaterThanOrEqual(0);
      expect(time).toBeLessThanOrEqual(1);

      if (index > 0) {
        expect(time).toBeGreaterThan(DEFAULT_TRANSITION_TIMES[index - 1]);
      }
    });
  });

  /**
   * Проверяет, что длительность анимации положительна и равна одной секунде.
   */
  it('uses a one-second duration', () => {
    expect(DEFAULT_DURATION).toBe(1);
  });
});
