import { describe, expect, it } from 'vitest';

import { GITHUB_PROFILE_URL } from './social';

/**
 * Тесты констант ссылок на социальные профили.
 */
describe('social constants', () => {
  /**
   * Проверяет, что ссылка на профиль GitHub использует HTTPS
   * и ведёт на нужный аккаунт.
   */
  it('points to the GitHub profile over HTTPS', () => {
    expect(GITHUB_PROFILE_URL).toBe('https://github.com/Michael3468');
  });
});
