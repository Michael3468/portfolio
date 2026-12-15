import { Link } from 'react-router-dom';

import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { NOT_FOUND_PAGE } from '@/shared/constants/seo';

import './styles.css';

type NotFoundProps = {
  /** Текст под заголовком. По умолчанию — «Page not found». */
  readonly message?: string;
};

/**
 * Страница «не найдено».
 *
 * Используется как fallback для неизвестных маршрутов (`*`) и для страницы
 * проекта с несуществующим id. Содержит код 404, пояснение и ссылку на главную.
 *
 * @param props.message - Текст под заголовком.
 * @returns {JSX.Element} Разметка страницы 404.
 */
export default function NotFound({ message = 'Page not found' }: NotFoundProps) {
  useDocumentMeta({
    title: NOT_FOUND_PAGE.title,
    description: NOT_FOUND_PAGE.description,
    path: '/',
    noindex: true,
    canonical: false,
  });

  return (
    <main className="section">
      <div className="container not-found">
        <h1 className="title-1 main-text-shadow">404</h1>

        <p className="not-found__message text-shadow">{message}</p>

        <Link to="/" className="not-found__link">
          Back to home
        </Link>
      </div>
    </main>
  );
}
