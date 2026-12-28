/**
 * Проверяет, что строка — корректный абсолютный `http`/`https`-URL без логина,
 * пароля, пробельных и управляющих символов.
 *
 * Используется для ссылок из `projects.json` и для атрибута `href` компонентов,
 * чтобы данные не могли подставить `javascript:` или `data:`-схему.
 *
 * @param value - Проверяемая строка.
 * @returns `true`, если адрес безопасен для перехода.
 */
export const isSafeHttpUrl = (value: string): boolean => {
  if (value.length === 0) {
    return false;
  }

  for (const character of value) {
    const code = character.charCodeAt(0);
    // Пробельные символы разрывают URL, управляющие — скрывают реальный адрес.
    if (character.trim().length === 0 || code <= 0x1f || code === 0x7f) {
      return false;
    }
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }

  const isAllowedProtocol = url.protocol === 'http:' || url.protocol === 'https:';
  // Логин и пароль в URL маскируют реальный домен назначения.
  return isAllowedProtocol && url.username.length + url.password.length === 0;
};
