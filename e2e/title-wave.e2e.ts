import { expect, test, type Page } from '@playwright/test';

import { TITLE_WAVE_STAGGER_MS } from '../src/components/Animations/AnimatedTitle/model/constants';
import { DEFAULT_DURATION } from '../src/components/Animations/AnimationScale3d/model/constants';

/**
 * E2E-тесты авто-волны заголовков в реальном браузере (chromium + WAAPI).
 *
 * Юнит-тесты AnimationScale3d работают с моками framer-motion и проверяют
 * только передаваемые transition; здесь же проверяется фактическая анимация:
 * буквы заголовка «Contacts» получают настоящие WAAPI-анимации (rubber band
 * по `transform`), у каждой — свой delay. Регрессия, которую ловят тесты:
 * transition.delay у framer-motion задаётся в секундах — если передать туда
 * миллисекунды, в волне будут анимироваться только буквы с нулевой задержкой,
 * а «залипший» флаг isPlaying навсегда отключит hover.
 *
 * Локаторы: заголовок находим по role + accessible name — в `AnimatedTitle`
 * корректный accessible name задаётся через `aria-label` (буквы-спаны
 * декоративные, `aria-hidden`), как в `OrbsTitle`. Сами буквы скрыты от
 * скринридеров, поэтому обращаемся к ним по структуре (`h1 > span`),
 * а не по role.
 */

interface WaveAnimation {
  readonly delay: number;
  readonly duration: number;
}

/** Текст заголовка на странице контактов (по нему считаем буквы и задержки). */
const TITLE_TEXT = 'Contacts';
const LETTER_COUNT = TITLE_TEXT.length;
const EXPECTED_DURATION_MS = DEFAULT_DURATION * 1000;
const FORWARD_DELAYS = Array.from(
  { length: LETTER_COUNT },
  (_, index) => index * TITLE_WAVE_STAGGER_MS,
);
const BACKWARD_DELAYS = [...FORWARD_DELAYS].reverse();
const MAX_WAVE_DELAY = Math.max(...FORWARD_DELAYS);
/** Допуск только на округление при переводе задержки из секунд в миллисекунды. */
const DELAY_TOLERANCE_MS = 1;

/** Читает WAAPI-анимации `transform` (rubber band) каждой буквы заголовка. */
async function getWaveAnimations(page: Page): Promise<WaveAnimation[][]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('h1 > span')).map((letter) =>
      Array.from(letter.getAnimations())
        .filter((animation) =>
          (animation.effect as KeyframeEffect | null)
            ?.getKeyframes()
            .some((frame) => 'transform' in frame),
        )
        .map((animation) => {
          const timing = animation.effect?.getTiming();
          return {
            delay: Number(timing?.delay ?? 0),
            duration: Number(timing?.duration ?? 0),
          };
        }),
    ),
  );
}

/** Ждёт появления WAAPI-анимации `transform` у первой буквы заголовка. */
async function waitForWaveTick(page: Page, timeout: number): Promise<void> {
  await page.waitForFunction(
    () => {
      const firstLetter = document.querySelector('h1 > span');
      return Boolean(
        firstLetter
          ?.getAnimations()
          .some((animation) =>
            (animation.effect as KeyframeEffect | null)
              ?.getKeyframes()
              .some((frame) => 'transform' in frame),
          ),
      );
    },
    { timeout },
  );
}

test('auto wave animates every letter with a stagger, alternating direction', async ({ page }) => {
  await page.goto('/contacts');
  // Accessible name заголовка задан через aria-label в AnimatedTitle;
  // проверка заодно охраняет доступность побуквенного заголовка.
  await expect(page.getByRole('heading', { level: 1, name: 'Contacts' })).toBeVisible();

  // Тик 1: волна слева направо — задержки 0, stagger, 2 * stagger, …
  await waitForWaveTick(page, 15_000);

  const forwardWaves = await getWaveAnimations(page);
  // В момент тика у каждой буквы создана ровно одна rubber-band анимация
  expect(forwardWaves.map((animations) => animations.length)).toEqual(Array(LETTER_COUNT).fill(1));
  expect(
    forwardWaves.every(
      (list) => Math.abs(list[0].duration - EXPECTED_DURATION_MS) <= DELAY_TOLERANCE_MS,
    ),
  ).toBe(true);
  forwardWaves.forEach((list, index) => {
    expect(Math.abs(list[0].delay - FORWARD_DELAYS[index])).toBeLessThanOrEqual(DELAY_TOLERANCE_MS);
  });

  // Тик 2: волна справа налево — задержки зеркально отражаются
  await page.waitForFunction(
    (halfMaxDelay) => {
      const firstLetter = document.querySelector('h1 > span');
      return Array.from(firstLetter?.getAnimations() ?? []).some(
        (animation) => Number(animation.effect?.getTiming().delay ?? 0) > halfMaxDelay,
      );
    },
    MAX_WAVE_DELAY / 2,
    { timeout: 15_000 },
  );

  const backwardWaves = await getWaveAnimations(page);
  expect(backwardWaves.map((animations) => animations.length)).toEqual(Array(LETTER_COUNT).fill(1));
  backwardWaves.forEach((list, index) => {
    expect(Math.abs(list[0].delay - BACKWARD_DELAYS[index])).toBeLessThanOrEqual(
      DELAY_TOLERANCE_MS,
    );
  });

  // Волны завершаются — и hover по средней букве по-прежнему работает
  // (регрессия «залипшего» isPlaying после отложенных анимаций волны)
  await page.waitForFunction(
    () =>
      Array.from(document.querySelectorAll('h1 > span')).every(
        (letter) =>
          !letter
            .getAnimations()
            .some((animation) =>
              (animation.effect as KeyframeEffect | null)
                ?.getKeyframes()
                .some((frame) => 'transform' in frame),
            ),
      ),
    { timeout: 10_000 },
  );

  await page.locator('h1 > span').nth(3).hover();
  await page.waitForFunction(
    () => {
      const letter = document.querySelectorAll('h1 > span')[3];
      return letter?.getAnimations().some((animation) => {
        if (animation.playState !== 'running') {
          return false;
        }
        return (
          (animation.effect as KeyframeEffect | null)
            ?.getKeyframes()
            .some((frame) => 'transform' in frame) ?? false
        );
      });
    },
    { timeout: 5_000 },
  );
});

test('prefers-reduced-motion disables the auto wave', async ({ page }) => {
  // Фейковые часы: интервал волны детерминированно промотается без
  // реального ожидания (в отличие от page.waitForTimeout).
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/contacts');
  await expect(page.getByRole('heading', { level: 1, name: 'Contacts' })).toBeVisible();

  // Промотали больше TITLE_WAVE_INTERVAL_MS (10 с) — тик волны должен был
  // произойти, но при reduced motion он не запускается.
  await page.clock.runFor(11_000);

  const waves = await getWaveAnimations(page);
  expect(waves.every((animations) => animations.length === 0)).toBe(true);
});
