# Style Guide

Единый гайд по стилю и архитектуре проекта **Portfolio** (Vite + React 19 + TypeScript).
Правила обязательны для всего нового кода и для рефакторинга существующего.

---

## 1. Общие принципы

- **React 19** с новым JSX-трансформом (`react-jsx`): импорт `React` не требуется.
- **TypeScript strict**: включена строгая типизация (`strict: true`); запрещены неявные
  `any`, неиспользуемые переменные и нечитаемые поля.
- Предпочитаем функциональные компоненты и хуки; классовые компоненты не используются.
- Компоненты декларативные, без побочных эффектов вне `useEffect`.
- Комментарии, документация и JSDoc — на русском; UI-тексты, код и имена — на английском
  (интерфейс сайта англоязычный, в `index.html` указан `<html lang="en">`).
- Форматирование — Prettier, линтинг — ESLint 9 (flat config). Перед PR обязательны
  `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run test:coverage`,
  `npm run test:e2e` и `npm run test:a11y` (полный прогон тестов — `npm run test:all`).

## 2. Компоненты

Создавай компоненты через **function declaration**:

```tsx
export default function SettingsPage() {
  return <h1>Settings</h1>;
}
```

Запрещено:

- стрелочные функции в качестве компонентов:

  ```tsx
  // ❌ так нельзя
  const SettingsPage = () => <h1>Settings</h1>;
  ```

- устаревший тип `React.FC<>` / `FC<>` — типизируй через параметры функции
  (см. раздел «Пропсы»).

## 3. Пропсы

Для всех компонентов используй **readonly props**.

Интерфейс пропсов экспортируется, имя формируется по имени компонента:
`ComponentNameProps`. Поля объявляются через `readonly`:

```tsx
export interface ButtonProps {
  readonly children: React.ReactNode;
}

export default function Button({ children }: ButtonProps) {
  return <button type="button">{children}</button>;
}
```

Импорт типов из `react` делается явно (`import type { ReactNode } from 'react'`),
без обращения через глобальный `React.`.

## 4. Структура каталогов

### 4.1 Подкомпоненты и переиспользуемые элементы — `UI/`

Мелкие и/или переиспользуемые компоненты выносятся в каталог **`UI/` родительского
компонента**. Например, у компонента `components/Navbar` кнопка переключения темы лежит
в `components/Navbar/UI/ButtonToggleDarkMode.tsx`, а карточка проекта — в
`pages/Projects/UI/Project.tsx`.

### 4.2 Функции — `model/lib.ts`

Утилитарные функции и «бизнес-логика» компонента/страницы выносятся в `model/lib.ts`
родительского каталога.

### 4.3 Константы — `model/constants.ts`

Локальные константы компонента/страницы выносятся в `model/constants.ts`. Примеры:

- `pages/Project/model/constants.ts` — `BUTTON_GRADIENT`;
- `pages/Projects/UI/model/constants.ts` — `DEFAULT_SHADOW_COLOR`,
  `INNER_SHADOW_COLOR_DARK`.

Общие константы живут в `src/shared/constants` (см. раздел «Константы»).

### 4.4 Реэкспорт через `index.ts`

Подкомпоненты реэкспортируются через **`index.ts` родительского каталога**, а наружу
экспортируются **только из `index.ts`**:

```tsx
// components/Navbar/index.ts
export { default as ButtonToggleDarkMode } from './UI/ButtonToggleDarkMode';
export { default as Navbar } from './Navbar';

// components/index.ts — баррель всех компонентов
export { ButtonToggleDarkMode, Navbar } from './Navbar';
```

Чтобы **избежать циклических импортов**, внутри родителя разрешено импортировать
собственные подкомпоненты напрямую (а не через `../index.ts`):

```tsx
// components/Navbar/Navbar.tsx
import ButtonToggleDarkMode from './UI/ButtonToggleDarkMode'; // ✅ прямой импорт
```

## 5. Доступность

- Всегда добавляй `aria-label`, где нужна (иконки-ссылки, переключатели, кнопки с
  иконками без видимого текста):

  ```tsx
  <button type="button" aria-label="Toggle theme" aria-pressed={isDark}>
    ...
  </button>
  ```

- Используй семантические элементы: `<button>` вместо кликабельного `<div>`,
  `<nav>`, `<li>` для списков, `<h1>`–`<h3>` для заголовков.
- Декоративные иконки помечай `alt=""` + `aria-hidden="true"`, значимые —
  осмысленным `alt`.

## 6. Типы

- Единая нотация **без венгерских префиксов**: `DarkMode`, `ProjectItem`,
  `ProjectsSection` (никаких `TProject`, `IDarkMode`, `typeDarkMode`).
- Поля интерфейсов — `readonly`.
- **Общие типы** выносятся в `src/shared/types` (файл `types.ts`, реэкспорт через
  `index.ts`):

  ```ts
  // src/shared/types/types.ts
  export type DarkMode = 'light' | 'dark';

  export interface ProjectItem {
    readonly id: number;
    readonly title: string;
    readonly skills: string;
    readonly img: string;
    // ...
  }
  ```

- Локальные типы страницы хранятся рядом с ней (например,
  `pages/Projects/Projects.types.ts` с `ProjectsSection`).

## 7. Константы

- **Общие константы** — в `src/shared/constants`:

  - `projects.ts` — `projects`, `projectsList`, `testTasksList` и `resolveImage`
    (данные проектов и тестовых заданий из `projects.json`);
  - `seo.ts` — SEO-константы и метаданные страниц: `SITE_URL`, `SITE_NAME`, `OG_IMAGE`,
    `TWITTER_CARD`, `THEME_COLORS`, `PAGES`, `STATIC_PAGES`, `INDEXABLE_PAGES`,
    `NOT_FOUND_PAGE`, `PROJECT_NOT_FOUND_PAGE`, `buildUrl`;
  - `siteUrl.ts` — `DEFAULT_SITE_URL`, `normalizeSiteUrl`, `resolveSiteUrl`,
    `getSiteUrlFromEnv`;
  - `social.ts` — `GITHUB_PROFILE_URL`;
  - реэкспорт всех констант (и связанных с ними типов) — через
    `src/shared/constants/index.ts`.

- **Локальные константы** — в `model/constants.ts` родительского компонента/страницы.

## 8. Стили и единицы измерения

- Все размеры в стилях задаются в относительных единицах **`rem`**; использование `px` запрещено.
- Пересчёт выполняется из базы **`1rem = 16px`** (например, `50px` → `3.125rem`).
- Допустимы только `0` без единиц измерения и обоснованные исключения, где `rem` неприменим.

### 8.1 Изображения и ассеты

- Растровые изображения интерфейса (обложки, превью, фоны) подключаются в формате **WebP**:
  для фото и сложных изображений — lossy, для графики с прозрачностью и точными цветами — lossless.
- Для векторных иконок и логотипов используется **SVG**.
- PNG/JPEG допустимы только как исходники для конвертации (`scripts/optimize-images.sh`)
  и технически обязательные файлы (`favicon`, иконки `manifest.json`, `og-image.png` для соцсетей).

## 9. Тесты

- **Всегда пиши тесты** для сделанных изменений (Vitest + Testing Library, jsdom).
- Тестовый файл располагается **рядом с модулем** и называется `*.test.tsx` /
  `*.test.ts` (например, `src/components/Navbar/UI/ButtonToggleDarkMode.test.tsx`).
- Покрываем рендер, ключевые атрибуты (`href`, `aria-label`, `alt`), пользовательские
  сценарии (клики, смена маршрута) и чистые функции (`findProjectById` и т.п.).
- В `src/setupTests.ts` подключены матчеры `@testing-library/jest-dom/vitest` и мок
  `window.matchMedia` для компонентов тёмной темы.
- Команды: `npm test` (watch) / `npm run test:run` (однократно).
- Также нужно писать тесты Playwright.
- Названия и описание всех тестов должны быть на английском языке.

## 10. Документация

- **Всегда читай `README.md` перед внесением изменений** в проект.
- **Обновляй `README.md`**, если изменения затрагивают структуру, команды, стек или тесты.
- **Всегда пиши** JSDoc на русском языке к компонентам React.js и функциям, с @param и @returns и если что-то меняется в функции обновляй JSDoc.
- Эту документацию обновлять не нужно.

## 11. Чек-лист проверки перед PR

1. `npm run format:check` — Prettier не нашёл отклонений форматирования (исправить — `npm run format`).
2. `npm run lint` — ESLint без ошибок (автофикс — `npm run lint:fix`).
3. `npm run typecheck` — проверка типов всех проектов (`tsc -b`).
4. `npm run test:coverage` — юнит-тесты зелёные и пороги покрытия из `vite.config.ts` выполнены
   (быстрый прогон без покрытия — `npm run test:run`).
5. `npm run test:e2e` — сборка и Playwright-тесты без `@a11y`.
6. `npm run test:a11y` — сборка и axe-скан доступности по WCAG A/AA; полный прогон
   тестов — `npm run test:all`.
7. `npm run build` — production-сборка (если `test:e2e`/`test:a11y` уже собирали проект,
   отдельный запуск не обязателен).
8. `README.md` актуален; при изменении правил — `agents/style-guide.md`.
