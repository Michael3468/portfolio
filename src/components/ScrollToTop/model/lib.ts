/**
 * Переводит фокус на первый `h1` документа, дожидаясь его появления.
 *
 * Нужно для SPA-навигации: после смены маршрута фокус остаётся на ссылке
 * в навбаре или теряется в `body`, а скринридер не узнаёт о новом содержимом.
 * Ленивые страницы рендерятся после `Suspense`, поэтому если заголовка ещё
 * нет в DOM, функция наблюдает за ним через `MutationObserver` и фокусирует,
 * когда он появится. Заголовку выставляется `tabindex="-1"` (вне tab-порядка),
 * а `preventScroll` сохраняет позицию прокрутки, заданную `ScrollToTop`.
 *
 * @param doc - Документ, в котором нужно найти и сфокусировать заголовок.
 * @returns Функция очистки: отключает наблюдение, если заголовок так и не появился.
 */
export const focusPageHeading = (doc: Document): (() => void) => {
  /**
   * Пытается сфокусировать заголовок, если он уже есть в документе.
   *
   * @returns `true`, если заголовок найден и сфокусирован.
   */
  const tryFocus = (): boolean => {
    const heading = doc.querySelector<HTMLElement>('h1');
    if (!heading) return false;

    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
    return true;
  };

  if (tryFocus()) {
    return () => {};
  }

  const observer = new MutationObserver(() => {
    if (tryFocus()) {
      observer.disconnect();
    }
  });

  observer.observe(doc.body, { childList: true, subtree: true });

  return () => observer.disconnect();
};
