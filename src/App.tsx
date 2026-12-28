import { LazyMotion } from 'framer-motion';
import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';

import {
  AppErrorBoundary,
  Footer,
  Navbar,
  PageLoader,
  ScrollToTop,
  SkillBackground,
} from './components';
import { upsertMeta } from './hooks/useDocumentMeta';
import { THEME_COLORS } from './shared/constants/seo';
import { useDarkModeStore } from './store/darkModeStore';

/**
 * Лениво подгружает набор DOM-анимаций framer-motion для `LazyMotion`.
 *
 * Наборы анимаций подгружаются отдельным чанком, а не входят в главный бандл.
 *
 * @returns Промис с набором анимаций `domAnimation`.
 */
const loadFeatures = () => import('framer-motion').then((res) => res.domAnimation);

// Страницы подгружаются по маршруту, чтобы не тянуть весь код в главный бандл.
// Импорты идут напрямую из файлов страниц, а не из барреля './pages',
// иначе ленивые чанки не разделились бы.
const Home = lazy(() => import('./pages/Home'));
const Projects = lazy(() => import('./pages/Projects/Projects'));
const Project = lazy(() => import('./pages/Project/Project'));
const Contacts = lazy(() => import('./pages/Contacts/Contacts'));
const NotFound = lazy(() => import('./pages/NotFound/NotFound'));

/**
 * Ленивые страницы внутри границы ошибок и Suspense.
 *
 * Вынесено в отдельный компонент, чтобы получить `useLocation` внутри
 * `BrowserRouter`: при смене маршрута ошибка сбрасывается, а не остаётся
 * на экране до перезагрузки.
 *
 * @returns {JSX.Element} Маршруты приложения с индикатором и экраном ошибки.
 */
function AppRoutes() {
  const location = useLocation();

  return (
    <AppErrorBoundary resetKeys={[location.pathname]}>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/project/:id" element={<Project />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </AppErrorBoundary>
  );
}

/**
 * Корневой компонент приложения.
 *
 * Подключает анимации framer-motion, тему, навигацию и ленивые страницы.
 *
 * @returns {JSX.Element} Разметка приложения.
 */
export default function App() {
  const darkMode = useDarkModeStore((state) => state.darkMode);

  // Цвет адресной строки мобильных браузеров следует за выбранной темой сайта
  useEffect(() => {
    upsertMeta('name', 'theme-color', THEME_COLORS[darkMode]);
  }, [darkMode]);

  return (
    // strict: framer-motion выбросит ошибку, если внутри случайно останется motion.* вместо m.*
    <LazyMotion features={loadFeatures} strict>
      <div className="App">
        <SkillBackground />

        <BrowserRouter>
          <ScrollToTop />
          <Navbar />

          <AppRoutes />

          <Footer />
        </BrowserRouter>
      </div>
    </LazyMotion>
  );
}
