/** Минимальный интерфейс объекта, умеющего перезагружать страницу. */
export interface ReloadTarget {
  readonly location: {
    readonly reload: () => void;
  };
}

/**
 * Перезагружает страницу через `location.reload()` переданного объекта.
 *
 * Объект передаётся аргументом, а не берётся из глобального `window`:
 * так функцию можно проверить в jsdom, где навигация не реализована.
 *
 * @param target - Объект с `location.reload`, обычно `window`.
 * @returns {void}
 */
export const reloadPage = (target: ReloadTarget): void => {
  target.location.reload();
};
