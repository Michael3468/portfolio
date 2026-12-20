import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

import { focusPageHeading } from './model/lib';

/**
 * Прокручивает страницу к началу и переводит фокус на заголовок новой страницы
 * при каждом изменении текущего пути (pathname) в React Router.
 *
 * Использует хук `useLocation` для отслеживания маршрута и хук `useEffect`:
 * при его изменении вызывается `window.scrollTo(0, 0)`, а фокус переносится
 * на `h1` новой страницы. Если ленивая страница ещё загружается, `focusPageHeading`
 * ждёт появления заголовка в DOM. При первой загрузке фокус не трогается,
 * чтобы не пропускать контекст страницы в скринридере.
 *
 * Ничего не рендерит, поэтому возвращает `null`.
 *
 * @returns {null} Всегда возвращает `null`.
 */
export default function ScrollToTop() {
  const { pathname } = useLocation();
  const previousPathnameRef = useRef(pathname);

  useEffect(() => {
    window.scrollTo(0, 0);

    // Первый запуск эффекта — начальная загрузка страницы: фокус остаётся у пользователя.
    if (previousPathnameRef.current === pathname) {
      return undefined;
    }

    previousPathnameRef.current = pathname;
    return focusPageHeading(document);
  }, [pathname]);

  return null;
}
