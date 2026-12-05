import type { ReactNode } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import ErrorFallback from './UI/ErrorFallback';

import './styles.css';

export interface AppErrorBoundaryProps {
  readonly children: ReactNode;
  /**
   * Значения, при изменении которых сбрасывается перехваченная ошибка.
   * В приложении сюда передаётся текущий путь: переход на другую страницу
   * должен убирать экран ошибки, а не оставлять его до перезагрузки.
   */
  readonly resetKeys?: readonly unknown[];
}

/**
 * Граница ошибок приложения.
 *
 * Перехватывает ошибки рендера и загрузки ленивых чанков внутри страниц,
 * показывает экран с кнопкой перезагрузки и пишет ошибку в консоль.
 * Навигация остаётся рабочей: шапка и подвал находятся снаружи границы.
 *
 * @param props - пропсы компонента.
 * @param props.children - Дерево страниц, которое нужно защитить.
 * @param props.resetKeys - Значения, при изменении которых ошибка сбрасывается.
 * @returns {JSX.Element} Дочернее дерево или экран ошибки.
 */
export default function AppErrorBoundary({ children, resetKeys }: AppErrorBoundaryProps) {
  return (
    <ErrorBoundary
      FallbackComponent={ErrorFallback}
      onError={(error, info) => {
        // Ошибку нужно видеть в консоли: без этого падение чанка выглядит
        // как «пустая страница» и его сложно диагностировать.
        console.error('Unhandled application error', error, info);
      }}
      resetKeys={resetKeys ? [...resetKeys] : undefined}
    >
      {children}
    </ErrorBoundary>
  );
}
