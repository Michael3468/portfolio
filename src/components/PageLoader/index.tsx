import './styles.css';

/**
 * Индикатор загрузки лениво подгружаемой страницы.
 *
 * Показывается внутри `Suspense`, пока браузер не загрузил чанк маршрута.
 * Текст доступен скринридерам через `role="status"`, а спиннер помечен
 * как декоративный. При `prefers-reduced-motion: reduce` вращение отключено.
 *
 * @returns {JSX.Element} Блок с вращающимся индикатором и подписью «Loading…».
 */
export default function PageLoader() {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <span className="page-loader__spinner" aria-hidden="true" />
      <span className="page-loader__text">Loading…</span>
    </div>
  );
}
