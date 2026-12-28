import { reloadPage } from '../model/lib';

export interface ErrorFallbackProps {
  /** Сбрасывает границу ошибки и повторяет рендер упавшего дерева. */
  readonly resetErrorBoundary: (...args: unknown[]) => void;
}

/**
 * Полноэкранный запасной интерфейс при ошибке рендера или загрузки чанка.
 *
 * Перезагрузка страницы — основной способ восстановления: после деплоя
 * старые чанки могут быть недоступны, и повторный импорт того же модуля
 * снова завершится ошибкой. Кнопка «Reload page» загружает свежий HTML
 * и актуальные хэши ассетов.
 *
 * @param props - пропсы компонента.
 * @param props.resetErrorBoundary - Сброс состояния границы ошибки.
 * @returns {JSX.Element} Экран ошибки с кнопкой перезагрузки.
 */
export default function ErrorFallback({ resetErrorBoundary }: ErrorFallbackProps) {
  /**
   * Перезагружает страницу, чтобы получить актуальные чанки после деплоя.
   *
   * @returns {void}
   */
  const handleReload = () => {
    resetErrorBoundary();
    reloadPage(window);
  };

  return (
    <main className="section error-fallback" role="alert">
      <div className="container error-fallback__content">
        <h1 className="title-1 main-text-shadow">Something went wrong</h1>

        <p className="error-fallback__text text-shadow">
          The page could not be loaded. Reload it to try again.
        </p>

        <button type="button" className="error-fallback__button" onClick={handleReload}>
          Reload page
        </button>
      </div>
    </main>
  );
}
