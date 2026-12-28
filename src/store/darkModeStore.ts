import { create } from 'zustand';
import { persist, type PersistStorage } from 'zustand/middleware';

import type { DarkMode } from '@/shared/types';

/** Ключ localStorage, под которым хранится выбранная тема. */
export const DARK_MODE_STORAGE_KEY = 'darkMode';

/**
 * Проверяет, что значение является допустимой темой оформления.
 *
 * @param value - Значение из хранилища или другого источника.
 * @returns `true`, если значение равно `'light'` или `'dark'`.
 */
const isDarkMode = (value: unknown): value is DarkMode => value === 'light' || value === 'dark';

/** Тема оформления по умолчанию, если сохранённый выбор отсутствует или недоступен. */
export const DEFAULT_DARK_MODE: DarkMode = 'dark';

/**
 * Определяет начальную тему: сохранённый выбор пользователя, а если его нет
 * или хранилище недоступно — тёмную тему по умолчанию.
 *
 * Логика дублируется в inline-скрипте `index.html`, который выставляет класс до отрисовки
 * (иначе была бы вспышка неверной темы). При изменении здесь обновите и скрипт.
 *
 * @returns {DarkMode} Текущая тема оформления.
 */
export const getInitialDarkMode = (): DarkMode => {
  try {
    const saved = localStorage.getItem(DARK_MODE_STORAGE_KEY);
    if (isDarkMode(saved)) {
      return saved;
    }
  } catch {
    // localStorage недоступен — используем тему по умолчанию
  }
  return DEFAULT_DARK_MODE;
};

type DarkModeState = {
  darkMode: DarkMode;
};

type DarkModeStore = DarkModeState & {
  setDarkMode: (darkMode: DarkMode) => void;
};

/**
 * Хранилище темы для persist-middleware. Тема лежит в localStorage простой строкой
 * `'light'` / `'dark'`, а не JSON-объектом persist: так её читает inline-скрипт в `index.html`.
 * Некорректные значения и ошибки доступа к localStorage игнорируются.
 */
const darkModeStorage: PersistStorage<DarkModeState> = {
  /**
   * Читает сохранённую тему из localStorage.
   *
   * @param name - Ключ хранилища.
   * @returns Состояние persist или `null`, если значения нет или оно некорректно.
   */
  getItem: (name) => {
    try {
      const saved = localStorage.getItem(name);
      return isDarkMode(saved) ? { state: { darkMode: saved }, version: 0 } : null;
    } catch (error) {
      console.error('getItem error: ' + error);
      return null;
    }
  },
  /**
   * Сохраняет выбранную тему простой строкой.
   *
   * @param name - Ключ хранилища.
   * @param value - Состояние persist с темой.
   * @returns {void}
   */
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value.state.darkMode);
    } catch (error) {
      // localStorage недоступен или заполнен — тема останется только в памяти
      console.error('setItem error: ' + error);
    }
  },
  /**
   * Удаляет сохранённую тему из localStorage.
   *
   * @param name - Ключ хранилища.
   * @returns {void}
   */
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch (error) {
      // localStorage недоступен — удалять нечего
      console.error('removeItem error: ' + error);
    }
  },
};

/**
 * Единственный источник правды о теме оформления. Выбор пользователя сохраняется
 * в localStorage автоматически при каждом изменении через `setDarkMode`.
 */
export const useDarkModeStore = create<DarkModeStore>()(
  persist(
    (set) => ({
      darkMode: getInitialDarkMode(),
      /**
       * Устанавливает тему оформления и сохраняет её в localStorage.
       *
       * @param darkMode - Новая тема оформления.
       * @returns {void}
       */
      setDarkMode: (darkMode) => set({ darkMode }),
    }),
    {
      name: DARK_MODE_STORAGE_KEY,
      storage: darkModeStorage,
      /**
       * Оставляет в persist-хранилище только выбранную тему.
       *
       * @param state - Текущее состояние стора.
       * @returns Объект с темой для сохранения.
       */
      partialize: (state) => ({ darkMode: state.darkMode }),
    },
  ),
);
