import { expect, test } from '@playwright/test';

/**
 * Проверяет визуальные состояния ссылок в хедере:
 * активный пункт выглядит как ссылка под курсором, фиолетового подчёркивания нет,
 * углы скруглены, а анимация наведения не дёргается у краёв ссылки.
 */

/**
 * Активная ссылка (на `/` это «Home») должна визуально совпадать с ссылкой
 * под курсором: инвертированные цвета, верхняя/нижняя линии и заливка,
 * скруглённые углы, но без фиолетового подчёркивания и без transition.
 */
test('active link looks like a hovered link without the purple underline', async ({ page }) => {
  await page.goto('/');

  const nav = page.getByRole('navigation');
  const active = nav.locator('.nav-list__link--active');

  await expect(active).toHaveText('Home');
  await expect(active).toHaveAttribute('aria-current', 'page');

  const styles = await active.evaluate((element) => {
    const link = getComputedStyle(element);
    const before = getComputedStyle(element, '::before');
    const after = getComputedStyle(element, '::after');

    return {
      color: link.color,
      backgroundImage: link.backgroundImage,
      textShadow: link.textShadow,
      transitionProperty: link.transitionProperty,
      beforeOpacity: before.opacity,
      beforeTransform: before.transform,
      afterOpacity: after.opacity,
      afterTransform: after.transform,
      afterRadius: after.borderRadius,
      afterBackground: after.backgroundColor,
    };
  });

  const navStyles = await nav.evaluate((element) => {
    const styles = getComputedStyle(element);
    return { background: styles.backgroundColor, color: styles.color };
  });

  // Активная ссылка инвертирована так же, как ссылка под курсором.
  expect(styles.color).toBe(navStyles.background);
  expect(styles.afterBackground).toBe(navStyles.color);
  expect(styles.textShadow).toBe('none');

  // Фиолетовая подчёркивающая линия убрана.
  expect(styles.backgroundImage).toBe('none');

  // Верхняя/нижняя линии и заливка видны, углы скруглены.
  // matrix(1, 0, 0, 1, 0, 0) — это scale(1), то есть конечное видимое состояние.
  expect(styles.beforeOpacity).toBe('1');
  expect(styles.beforeTransform).toBe('matrix(1, 0, 0, 1, 0, 0)');
  expect(styles.afterOpacity).toBe('1');
  expect(styles.afterTransform).toBe('matrix(1, 0, 0, 1, 0, 0)');
  expect(parseFloat(styles.afterRadius)).toBeGreaterThan(0);

  // Наведение на активную вкладку не запускает анимацию.
  expect(styles.transitionProperty).toBe('none');
});

/**
 * На каждом маршруте активен ровно один пункт навбара, и у него выставлен
 * `aria-current="page"` — это и подсветка, и подсказка для скринридеров.
 */
test('active link follows the route and exposes aria-current', async ({ page }) => {
  // Маршрут → ожидаемый активный пункт.
  const routes = [
    { path: '/', name: 'Home' },
    { path: '/projects', name: 'Projects' },
    { path: '/contacts', name: 'Contacts' },
  ] as const;

  for (const { path, name } of routes) {
    await page.goto(path);

    const activeLinks = page.getByRole('navigation').locator('.nav-list__link--active');
    await expect(activeLinks).toHaveCount(1);
    await expect(activeLinks).toHaveText(name);
    await expect(activeLinks).toHaveAttribute('aria-current', 'page');
  }
});

/**
 * При навигации с клавиатуры у ссылки видна рамка `:focus-visible`:
 * активная ссылка уже выглядит как наведённая, поэтому фокус нужно
 * обозначить отдельно.
 */
test('keyboard focus on a nav link shows a visible focus ring', async ({ page }) => {
  await page.goto('/');

  // Первые два Tab — ссылки логотипа (GitHub и Portfolio), третий — Home.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');

  const homeLink = page.getByRole('link', { name: 'Home' });
  await expect(homeLink).toBeFocused();

  const outline = await homeLink.evaluate((element) => {
    const styles = getComputedStyle(element);
    return { style: styles.outlineStyle, width: parseFloat(styles.outlineWidth) };
  });

  // Рамка считается видимой, только если у неё есть стиль и ненулевая толщина.
  expect(outline.style).not.toBe('none');
  expect(outline.width).toBeGreaterThan(0);
});

/**
 * Регрессия: из-за псевдоэлементов с `scaleY(2)` ссылка «дёргалась» при
 * наведении у нижнего края. Теперь они не участвуют в hit-testing, и
 * hover-состояние стабильно.
 */
test('hover animation at the link edges settles and does not flicker', async ({ page }) => {
  await page.goto('/');

  // Ждём загрузку шрифтов: до неё у ссылки другие размеры (Poppins подменяет
  // fallback-шрифт), и после reflow координаты из boundingBox устаревают —
  // точка «чуть ниже ссылки» начинает попадать в саму ссылку.
  await page.evaluate(() => document.fonts.ready);

  const link = page.getByRole('link', { name: 'Projects' });
  const rect = await link.boundingBox();

  expect(rect).not.toBeNull();
  if (!rect) return;

  // Снимок вычисленных стилей, чтобы сравнивать состояние до/после наведения.
  const readState = () =>
    link.evaluate((element) => {
      const before = getComputedStyle(element, '::before');
      return {
        color: getComputedStyle(element).color,
        beforeOpacity: before.opacity,
        beforeTransform: before.transform,
      };
    });

  const idleColor = (await readState()).color;

  // Курсор чуть ниже ссылки: невидимые псевдоэлементы не должны включать hover.
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height + 5);
  await expect.poll(async () => (await readState()).color).toBe(idleColor);

  // Курсор у самого нижнего края: анимация должна дойти до конечного состояния.
  const navBackground = await page
    .getByRole('navigation')
    .evaluate((element) => getComputedStyle(element).backgroundColor);

  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height - 1);
  await expect.poll(async () => (await readState()).color).toBe(navBackground);
  await expect
    .poll(async () => (await readState()).beforeTransform)
    .toBe('matrix(1, 0, 0, 1, 0, 0)');

  const settled = await readState();
  expect(settled.beforeOpacity).toBe('1');

  // И остаться в нём, а не дёргаться туда-обратно: вместо фиксированной паузы
  // ждём наблюдаемое условие — завершение всех CSS-переходов ссылки
  // (включая переходы её псевдоэлементов), после чего сверяем снимок стилей.
  await expect
    .poll(() => link.evaluate((element) => element.getAnimations({ subtree: true }).length))
    .toBe(0);

  expect(await readState()).toEqual(settled);
});
