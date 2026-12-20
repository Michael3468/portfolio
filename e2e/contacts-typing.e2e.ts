import { expect, test } from '@playwright/test';

import {
  EMAIL_ADDRESS,
  LOCATION_TEXT,
  TELEGRAM_LABEL,
} from '../src/pages/Contacts/model/constants';

/**
 * E2E-тесты анимации «печатной машинки» на странице контактов:
 * значения набираются по очереди, не стираются после завершения и остаются
 * на экране (в отличие от зацикленного подзаголовка на главной).
 */
test('contacts are typed one by one and stay on the page', async ({ page }) => {
  await page.goto('/contacts');

  const values = page.locator('.content-list__item .animation-typing__text');
  await expect(values).toHaveCount(3);

  await expect(values.nth(0)).toHaveText(LOCATION_TEXT, { timeout: 5000 });
  await expect(values.nth(1)).toHaveText(TELEGRAM_LABEL, { timeout: 5000 });
  await expect(values.nth(2)).toHaveText(EMAIL_ADDRESS, { timeout: 5000 });

  // В Home через 2 секунды после набора текст начинает удаляться — здесь он остаётся.
  await page.waitForTimeout(3000);
  await expect(values.nth(0)).toHaveText(LOCATION_TEXT);
  await expect(values.nth(1)).toHaveText(TELEGRAM_LABEL);
  await expect(values.nth(2)).toHaveText(EMAIL_ADDRESS);
});
