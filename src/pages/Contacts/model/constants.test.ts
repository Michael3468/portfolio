import { describe, expect, it } from 'vitest';

import {
  CONTACTS_LIST,
  CONTACTS_TITLE,
  EMAIL_ADDRESS,
  EMAIL_URL,
  TELEGRAM_LABEL,
  TELEGRAM_URL,
} from './constants';

/**
 * Набор тестов для констант страницы «Контакты».
 * Проверяет значения всех констант и структуру списка контактов.
 */
describe('Contacts model constants', () => {
  /**
   * Проверяет, что заголовок страницы «Контакты» задан корректно.
   */
  it('defines the contacts title', () => {
    expect(CONTACTS_TITLE).toBe('CONTACTS');
  });

  /**
   * Проверяет, что ссылка на Telegram задана корректно.
   */
  it('defines the telegram url', () => {
    expect(TELEGRAM_URL).toBe('https://t.me/mikhail3468');
  });

  /**
   * Проверяет, что видимая подпись Telegram — короткий ник, а не URL.
   */
  it('defines the telegram label', () => {
    expect(TELEGRAM_LABEL).toBe('@mikhail3468');
  });

  /**
   * Проверяет, что адрес электронной почты задан корректно.
   */
  it('defines the email address', () => {
    expect(EMAIL_ADDRESS).toBe('mikhail3468@yandex.ru');
  });

  /**
   * Проверяет, что ссылка на Email задана корректно.
   */
  it('defines the email url', () => {
    expect(EMAIL_URL).toBe('mailto:mikhail3468@yandex.ru');
  });

  /**
   * Проверяет, что список контактов содержит ожидаемые элементы
   * в корректном порядке: telegram, email.
   */
  it('builds the contacts list with expected items', () => {
    expect(CONTACTS_LIST).toHaveLength(2);

    expect(CONTACTS_LIST[0]).toEqual({
      id: 'telegram',
      title: 'Telegram',
      icon: 'telegram',
      link: {
        href: TELEGRAM_URL,
        label: TELEGRAM_LABEL,
      },
      withTextShadow: true,
    });

    expect(CONTACTS_LIST[1]).toEqual({
      id: 'email',
      title: 'Email',
      icon: 'email',
      link: {
        href: EMAIL_URL,
        label: EMAIL_ADDRESS,
      },
      withTextShadow: true,
    });
  });
});
