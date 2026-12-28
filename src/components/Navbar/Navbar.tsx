import { NavLink } from 'react-router-dom';

import { GITHUB_PROFILE_URL } from '@/shared/constants';

// Прямой импорт подкомпонента вместо '../index.ts' — чтобы избежать циклической
// зависимости: src/components/Navbar/index.ts реэкспортирует Navbar.
import gitHub from './icons/gitHub.svg';
import ButtonToggleDarkMode from './UI/ButtonToggleDarkMode';

import './styles.css';

/**
 * Верхняя навигационная панель сайта.
 *
 * Содержит ссылку на GitHub, логотип-ссылку на главную, ссылки на разделы
 * Home, Projects и Contacts с подсветкой активного маршрута и переключатель темы.
 *
 * @returns {JSX.Element} Разметка навигационной панели.
 */
export default function Navbar() {
  const activeLink = 'nav-list__link nav-list__link--active main-text-shadow';
  const normalLink = 'nav-list__link main-text-shadow';

  return (
    <nav className="nav">
      <div className="container">
        <div className="nav-row">
          <div className="logo">
            <a
              className="logo__github"
              href={GITHUB_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile"
            >
              <img className="logo__icon main-drop-shadow" src={gitHub} alt="" aria-hidden="true" />
            </a>

            <NavLink to="/" className="logo__link">
              <strong className="main-text-shadow">Portfolio</strong>
            </NavLink>
          </div>

          <ul className="nav-list">
            <li className="nav-list__item">
              <NavLink to="/" className={({ isActive }) => (isActive ? activeLink : normalLink)}>
                Home
              </NavLink>
            </li>
            <li className="nav-list__item">
              <NavLink
                to="/projects"
                className={({ isActive }) => (isActive ? activeLink : normalLink)}
              >
                Projects
              </NavLink>
            </li>
            <li className="nav-list__item">
              <NavLink
                to="/contacts"
                className={({ isActive }) => (isActive ? activeLink : normalLink)}
              >
                Contacts
              </NavLink>
            </li>
          </ul>

          {/* Кнопка идёт после ссылок и в DOM, и визуально, чтобы Tab шёл слева направо */}
          <ButtonToggleDarkMode />
        </div>
      </div>
    </nav>
  );
}
