import { useEffect } from 'react';

import { useDarkModeStore } from '@/store/darkModeStore';

import moon from './moon.svg';
import sun from './sun.svg';

import './ButtonToggleDarkMode.css';

/**
 * Кнопка переключения светлой и тёмной темы.
 *
 * Меняет тему в zustand-сторе и синхронизирует класс `dark` на `<html>`,
 * чтобы CSS-переменные темы применились ко всему документу. Состояние
 * доступности передаётся через `aria-label` и `aria-pressed`.
 *
 * @returns {JSX.Element} Кнопка с иконками солнца и луны.
 */
export default function ButtonToggleDarkMode() {
  const darkMode = useDarkModeStore((state) => state.darkMode);
  const setDarkMode = useDarkModeStore((state) => state.setDarkMode);

  /**
   * Переключает текущую тему на противоположную.
   *
   * @returns {void}
   */
  const toggleDarkMode = () => {
    setDarkMode(darkMode === 'light' ? 'dark' : 'light');
  };

  useEffect(() => {
    // Класс стоит на <html>: inline-скрипт в index.html ставит его до отрисовки
    document.documentElement.classList.toggle('dark', darkMode === 'dark');
  }, [darkMode]);

  const btnNormal = 'dark-mode-btn';
  const btnActive = 'dark-mode-btn dark-mode-btn--active';

  return (
    <button
      type="button"
      className={darkMode === 'dark' ? btnActive : btnNormal}
      onClick={toggleDarkMode}
      aria-label="Toggle theme"
      aria-pressed={darkMode === 'dark'}
    >
      <img src={sun} alt="" aria-hidden="true" className="dark-mode-btn__icon" />
      <img src={moon} alt="" aria-hidden="true" className="dark-mode-btn__icon" />
    </button>
  );
}
