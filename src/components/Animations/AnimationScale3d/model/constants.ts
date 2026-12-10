/**
 * Keyframes трансформации анимации «rubber band» для одной буквы.
 * Количество значений должно совпадать с `DEFAULT_TRANSITION_TIMES`.
 */
export const RUBBER_BAND_KEYFRAMES = [
  'scale3d(1, 1, 1)',
  'scale3d(1.4, .55, 1)',
  'scale3d(.75, 1.25, 1)',
  'scale3d(1.25, .85, 1)',
  'scale3d(.9, 1.05, 1)',
  'scale3d(1, 1, 1)',
];

/** Значения `times` для keyframes анимации «rubber band» по умолчанию. */
export const DEFAULT_TRANSITION_TIMES = [0, 0.4, 0.6, 0.7, 0.8, 0.9];

/** Длительность анимации «rubber band» в секундах. */
export const DEFAULT_DURATION = 1;
