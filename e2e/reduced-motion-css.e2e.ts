import { expect, test, type Locator } from '@playwright/test';

/**
 * E2E-тесты бесконечных CSS-анимаций и их отключения при
 * `prefers-reduced-motion: reduce`:
 * - подсветка `.neon-text` в шапке (`glow`);
 * - пульсация карточек проектов при наведении (`pulse-animation`).
 */

/** Читает имя CSS-анимации элемента из вычисленных стилей. */
async function getAnimationName(locator: Locator): Promise<string> {
  return locator.evaluate((element) => getComputedStyle(element).animationName);
}

/** Проверяет, что у элемента нет активной CSS-анимации с указанным именем. */
async function hasCssAnimation(locator: Locator, name: string): Promise<boolean> {
  return locator.evaluate(
    (element, animationName) =>
      element
        .getAnimations()
        .some(
          (animation): animation is CSSAnimation =>
            animation instanceof CSSAnimation && animation.animationName === animationName,
        ),
    name,
  );
}

test('neon text in the header glows by default', async ({ page }) => {
  await page.goto('/');

  const neonText = page.locator('.neon-text');
  await expect(neonText).toBeVisible();
  await expect.poll(() => getAnimationName(neonText)).toBe('glow');
});

test('project card pulses on hover by default', async ({ page }) => {
  await page.goto('/projects');

  const card = page
    .locator('.projects-slider__track .project.pulse-animation:not([inert])')
    .first();
  await expect(card).toBeVisible();
  await card.hover();
  await expect.poll(() => getAnimationName(card)).toBe('pulse-animation');
});

test('prefers-reduced-motion disables infinite header and card animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/');
  const neonText = page.locator('.neon-text');
  await expect(neonText).toBeVisible();
  await expect.poll(() => getAnimationName(neonText)).toBe('none');
  expect(await hasCssAnimation(neonText, 'glow')).toBe(false);

  await page.goto('/projects');
  const card = page
    .locator('.projects-slider__track .project.pulse-animation:not([inert])')
    .first();
  await expect(card).toBeVisible();
  await card.hover();
  await expect.poll(() => getAnimationName(card)).toBe('none');
  expect(await hasCssAnimation(card, 'pulse-animation')).toBe(false);
});
