import { Header } from '@/components';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { PAGES } from '@/shared/constants/seo';

/**
 * Главная страница портфолио.
 *
 * Рендерит шапку сайта (Header) и секцию с перечнем навыков,
 * сгруппированных по направлениям: Frontend, Backend и Testing.
 *
 * @returns {JSX.Element} Фрагмент с шапкой и списком навыков.
 */
export default function Home() {
  useDocumentMeta(PAGES.home);

  return (
    <>
      <Header />

      <main className="section">
        <div className="container">
          <ul className="content-list">
            <li className="content-list__item">
              <h2 className="title-2 text-shadow">Frontend</h2>
              <p className="text-shadow">
                HTML, PUG, CSS, SCSS, JavaScript, TypeScript, NextJS, ReactJS, Redux, Redux Toolkit,
                Redux Thunk, MobX, NPM, BootStrap, TailwindCSS, Webpack, Vite
              </p>
            </li>

            <li className="content-list__item">
              <h2 className="title-2 text-shadow">Backend</h2>
              <p className="text-shadow">
                NodeJS, ExpressJS, MongoDB, PostgreSQL, Mongoose, Sequelize, Django REST Framework
              </p>
            </li>

            <li className="content-list__item">
              <h2 className="title-2 text-shadow">Testing</h2>
              <p className="text-shadow">Vitest, Testing Library, Playwright, jsdom, axe-core</p>
            </li>
          </ul>
        </div>
      </main>
    </>
  );
}
