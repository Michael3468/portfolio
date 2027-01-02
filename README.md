# Portfolio

Сайт-портфолио фронтенд-разработчика: главная страница с анимациями, список проектов
и тестовых заданий, детальные страницы проектов и контакты.

Мигрирован с **Create React App (React 18) + Storybook** на **Vite + React 19** без Storybook.
План миграции — [`docs/archive/MIGRATION_PLAN.md`](./docs/archive/MIGRATION_PLAN.md) (архив).
Правила стиля и архитектуры кода — [`agents/style-guide.md`](./agents/style-guide.md).
Ручная проверка доступности — [`docs/a11y-checklist.md`](./docs/a11y-checklist.md).

## Стек

- **Vite 8** — сборщик и dev-сервер
- **React 19** (`react` / `react-dom`), JSX transform `react-jsx`
- **TypeScript 5.x** — строгая типизация, `moduleResolution: bundler`
- **React Router 7** — роутинг (API v6 сохранён): `/`, `/projects`, `/project/:id`, `/contacts`,
  `*` → страница 404 (`NotFound`)
- **framer-motion** — анимации (заголовки, буквы, «rubber band» эффект); `LazyMotion`
  подключён с набором фич `domAnimation`, в коде используется `m.*`, а не `motion.*`.
  Набор фич импортируется статически: `framer-motion` всё равно статически
  импортируется компонентом `AnimationScale3d`, поэтому вынести его в отдельный
  чанк динамическим импортом нельзя (Rollup иначе выдаёт `INEFFECTIVE_DYNAMIC_IMPORT`)
- **react-error-boundary** — граница ошибок вокруг ленивых страниц: при падении чанка
  показывается экран с кнопкой перезагрузки
- **zustand** — состояние тёмной темы (вместо Recoil, см. раздел «Перенос»)
- **CSS** — глобальные стили и CSS-переменные темы (без препроцессора)
- **Vitest + Testing Library 16** — юнит-тесты (jsdom)
- **Playwright** — e2e smoke-тесты собранного сайта (chromium)
- **ESLint 9 (flat config) + Prettier** — линтинг и форматирование; правила
  `react/no-danger`, `no-eval`, `no-new-func`, `no-script-url` и `no-restricted-syntax`
  запрещают `dangerouslySetInnerHTML`, `innerHTML`/`outerHTML`, `insertAdjacentHTML`,
  `document.write`, `eval`/`new Function` и `javascript:`-URL
- **husky + lint-staged** — Git-хуки: pre-commit (lint-staged + тесты) и pre-push
  (полный прогон lint/typecheck/format/test)

## Команды

| Команда                  | Описание                                                |
| ------------------------ | ------------------------------------------------------- |
| `npm install`            | Установка зависимостей                                  |
| `npm run dev`            | Dev-сервер Vite (HMR), http://localhost:5173            |
| `npm run build`          | Проверка типов (`tsc -b`) + production-сборка в `dist/` |
| `npm run typecheck`      | Только проверка типов (`tsc -b`)                        |
| `npm run preview`        | Локальный просмотр production-сборки (`vite preview`)   |
| `npm run preview:static` | Статический сервер `dist/` без SPA-fallback, порт 4174  |
| `npm test`               | Запуск юнит-тестов (Vitest, watch-режим)                |
| `npm run test:run`       | Однократный запуск юнит-тестов                          |
| `npm run test:coverage`  | Coverage report (Vitest + provider v8)                  |
| `npm run test:e2e`       | Сборка + Playwright smoke-тесты (без a11y, см. `@a11y`) |
| `npm run test:a11y`      | Сборка + axe-core скан доступности (WCAG A/AA, e2e)     |
| `npm run test:all`       | Все тесты: юнит-тесты + a11y + остальные e2e            |
| `npm run lint`           | Проверка ESLint (flat config)                           |
| `npm run lint:fix`       | Автоисправление ESLint                                  |
| `npm run format`         | Форматирование Prettier                                 |
| `npm run format:check`   | Проверка форматирования Prettier (без записи)           |

`npm run typecheck` проверяет все три проекта из `tsconfig.json`: приложение (`src/`),
Node-инструменты (`vite.config.ts`, `vite-plugins/`, `scripts/serve-static.mjs` и
`scripts/nginx-conf.test.mjs` с `allowJs`/`checkJs`) и e2e-тесты (`playwright.config.ts`,
`e2e/**/*.e2e.ts`).

> Требуется Node.js **22.x (≥ 22.22.2)**, **24.x (≥ 24.15.0)** или **26+** — диапазон
> закреплён в `engines` в `package.json` (`^22.22.2 || ^24.15.0 || >=26.0.0`) и учитывает
> требования Vitest 5, jsdom 30 и остальных инструментов. Рабочая версия зафиксирована
> в `.nvmrc` — Node **v24**; на ней проект и проверяется.

> Импорты вне текущего каталога пишутся через алиас `@` (= `src/`), например
> `import { getLetters } from '@/shared/lib'`; относительные `./` — только внутри каталога.

## Структура проекта

```
portfolio/
├── index.html                   # точка входа Vite (в корне): маркер <!--seo-head--> для мета-тегов
├── vercel.json                  # security-заголовки для деплоя на Vercel (блок headers)
├── vite.config.ts               # react-плагин + seo-плагин + alias @ + конфиг Vitest
├── vite-plugins/
│   ├── seo.ts                   # плагин предрендера: мета-теги страниц и проектов,
│   │                            # 404.html, _redirects, _headers, robots.txt, sitemap.xml
│   └── seo.test.ts              # тесты seo-плагина
├── playwright.config.ts         # Playwright: smoke-тесты на статическом сервере dist/
├── e2e/
│   ├── helpers/
│   │   └── projects.ts          # общий загрузчик projects.json: ProjectData, projects,
│   │                            # getProjectBySection, sampleProject, sampleTestTask
│   ├── routes.e2e.ts            # e2e: роутинг, 404, deep links, пререндер проектов,
│   │                            #      метаданные, фокус при SPA-переходах, inline-тема
│   ├── navbar-logo-spin.e2e.ts  # e2e: вращение иконки GitHub + reduced motion
│   ├── navbar-active-link.e2e.ts # e2e: активная ссылка навбара и hover у краёв
│   ├── reduced-motion-css.e2e.ts # e2e: CSS-анимации (neon-text, pulse) + reduced motion
│   ├── a11y.e2e.ts              # e2e: axe-скан WCAG A/AA + имена карточек проектов
│   ├── contacts-typing.e2e.ts   # e2e: поочерёдный набор контактов без удаления
│   ├── title-wave.e2e.ts        # e2e: авто-волна заголовков (getAnimations) + hover
│   ├── external-links.e2e.ts    # e2e: внешние ссылки проектов — только https: и rel="noopener noreferrer"
│   ├── fonts-loading.e2e.ts     # e2e: self-hosted WOFF2 в CSS и фактическая загрузка шрифтов
│   └── csp.e2e.ts               # e2e: CSP из dist/_headers, нет нарушений, inline-стили работают
├── scripts/
│   ├── optimize-images.sh       # конвертация исходных JPG → WebP (нужен ffmpeg с libwebp)
│   ├── serve-static.mjs         # статический сервер dist/ для e2e (без SPA-fallback),
│   │                            # отдаёт заголовки из dist/_headers
│   ├── serve-static.test.mjs    # юнит-тесты сервера: isInsideRoot, resolveFile, GET/HEAD, traversal, _headers
│   ├── nginx-conf.test.mjs      # тест nginx.conf.example и vercel.json: security-заголовки,
│   │                            # CSP-хеш inline-скрипта темы, gzip, HTTP → HTTPS
├── deploy/
│   └── nginx.conf.example       # пример try_files / error_page 404, server_tokens off,
│                                # HTTP → HTTPS, security-заголовки, CSP с hash
│                                # inline-скрипта темы и gzip
├── agents/
│   └── style-guide.md           # правила стиля и архитектуры кода
├── docs/
│   ├── a11y-checklist.md        # ручной чек-лист проверки доступности
│   ├── plan.md                  # отчёт анализа проекта и план улучшений
│   └── archive/
│       └── MIGRATION_PLAN.md    # архивный план миграции CRA → Vite
├── .github/workflows/ci.yml     # CI: audit → format:check → lint → typecheck → test:coverage → build → e2e
├── .github/dependabot.yml       # еженедельные PR обновлений npm и GitHub Actions
├── .husky/pre-commit            # lint-staged + test:run + test:a11y + test:e2e
├── .husky/pre-push              # полный прогон lint/typecheck/format/test + a11y
├── .prettierrc                  # конфиг Prettier
├── .prettierignore              # исключения Prettier: артефакты сборки и тестов
├── .gitignore
├── .nvmrc                       # v24.16.0
├── eslint.config.js             # ESLint 9 flat config (react, react-hooks, sonarjs, import-helpers)
├── package.json                 # скрипты, зависимости и engines (диапазон версий Node)
├── tsconfig.json                # корневой solution-файл: ссылки на три проекта ниже
├── tsconfig.app.json            # проект приложения (src/, strict, алиас @)
├── tsconfig.node.json           # проект Node-инструментов (vite.config.ts, vite-plugins, scripts)
├── tsconfig.e2e.json            # проект e2e-тестов (playwright.config.ts, e2e/**)
├── AGENTS.md                    # правила проекта (главный — agents/style-guide.md)
├── public/                      # иконки (favicon.ico/svg, favicon-16/32/96.png, apple-touch-icon.png,
│                                #  logo192/512.png, icon-maskable-192/512.png, safari-pinned-tab.svg),
│                                #  og-image.png (1200×630) и manifest.json
│                                # (robots.txt и sitemap.xml в public/ нет: их генерирует seo-плагин
│                                #  при сборке прямо в dist/, см. раздел «SEO и мета-теги»)
└── src/
    ├── main.tsx                 # точка входа приложения (бывший index.tsx)
    ├── main.test.tsx            # тест монтирования приложения в #root и StrictMode
    ├── App.tsx                  # маршрутизация (BrowserRouter + Routes) + LazyMotion
    │                            # + ErrorBoundary и Suspense с индикатором загрузки
    ├── App.test.tsx             # тест приложения (Vitest + Testing Library)
    ├── setupTests.ts            # jest-dom + установка управляемого мока window.matchMedia
    ├── test/
    │   ├── matchMedia.ts        # конфигурируемый мок matchMedia (matches, change, подписки)
    │   └── matchMedia.test.ts   # тесты мока matchMedia
    ├── vite-env.d.ts            # типы Vite (бывший react-app-env.d.ts)
    ├── store/
    │   ├── darkModeStore.ts     # zustand-стор тёмной темы
    │   └── darkModeStore.test.ts
    ├── hooks/
    │   ├── useDocumentMeta.ts   # клиентские метаданные: title, description, canonical, OG
    │   ├── useDocumentMeta.test.ts
    │   ├── usePrefersReducedMotion.ts   # подписка на prefers-reduced-motion
    │   └── usePrefersReducedMotion.test.ts
    ├── assets/
    │   ├── fonts/               # локальные WOFF2: DM Sans, Poppins и Raleway (latin/latin-ext)
    │   ├── icons/               # иконки GitHub / Live Demo
    │   └── styles/              # fonts.css, main.css, reset.css, pulse-animation.css
    ├── components/
    │   ├── index.ts             # реэкспорт компонентов (баррель)
    │   ├── index.test.ts        # barrel-тест реэкспортов
    │   ├── AppErrorBoundary/
    │   │   ├── AppErrorBoundary.tsx  # граница ошибок + сброс при смене маршрута
    │   │   ├── AppErrorBoundary.test.tsx
    │   │   ├── index.ts
    │   │   ├── index.test.ts    # barrel-тест реэкспорта
    │   │   ├── styles.css
    │   │   ├── model/
    │   │   │   ├── lib.ts             # reloadPage (подменяется в тестах)
    │   │   │   └── lib.test.ts
    │   │   └── UI/
    │   │       ├── ErrorFallback.tsx     # экран ошибки с кнопкой Reload page
    │   │       └── ErrorFallback.test.tsx
    │   ├── PageLoader/
    │   │   ├── PageLoader.tsx   # доступный индикатор загрузки для Suspense
    │   │   ├── PageLoader.test.tsx
    │   │   ├── index.ts         # реэкспорт PageLoader
    │   │   ├── index.test.ts    # barrel-тест реэкспорта
    │   │   └── styles.css
    │   ├── ScrollToTop/
    │   │   ├── ScrollToTop.tsx  # скролл к началу и фокус на h1 при смене маршрута
    │   │   ├── ScrollToTop.test.tsx
    │   │   ├── index.ts         # реэкспорт ScrollToTop
    │   │   ├── index.test.ts    # barrel-тест реэкспорта
    │   │   └── model/
    │   │       ├── lib.ts       # focusPageHeading: фокус на h1, ожидание ленивой страницы
    │   │       └── lib.test.ts
    │   ├── SkillBackground/
    │   │   ├── SkillBackground.tsx  # фон с SVG-иконками навыков, параллакс за мышью
    │   │   ├── SkillBackground.test.tsx
    │   │   ├── SkillBackground.nullRef.test.tsx  # защитная ветка без привязанного ref
    │   │   ├── index.ts         # реэкспорт SkillBackground
    │   │   ├── index.test.ts    # barrel-тест реэкспорта
    │   │   ├── styles.css
    │   │   └── model/
    │   │       ├── constants.ts       # позиции и прозрачность плиток
    │   │       ├── constants.test.ts
    │   │       ├── lib.ts             # параллакс, снег и покачивание иконок
    │   │       └── lib.test.ts
    │   ├── Animations/
    │   │   ├── AnimationScale3d/
    │   │   │   ├── AnimationScale3d.tsx  # анимация «rubber band» букв (hover + автозапуск
    │   │   │   │                         # по playSignal с задержкой waveDelay)
    │   │   │   ├── AnimationScale3d.test.tsx
    │   │   │   ├── index.ts              # реэкспорт AnimationScale3d
    │   │   │   ├── index.test.ts         # barrel-тест реэкспорта
    │   │   │   └── model/
    │   │   │       ├── constants.ts  # keyframes и тайминги анимации
    │   │   │       └── constants.test.ts
    │   │   ├── AnimatedTitle/
    │   │   │   ├── AnimatedTitle.tsx   # анимированный заголовок страницы (h1/h2)
    │   │   │   │                       # с авто-волной «rubber band» каждые 10 секунд;
    │   │   │   │                       # доступность: aria-label на заголовке,
    │   │   │   │                       # буквы — декоративные (aria-hidden)
    │   │   │   ├── AnimatedTitle.test.tsx
    │   │   │   ├── index.ts            # barrel-реэкспорт AnimatedTitle
    │   │   │   ├── index.test.ts       # barrel-тест реэкспорта
    │   │   │   └── model/
    │   │   │       ├── constants.ts       # TITLE_WAVE_INTERVAL_MS, TITLE_WAVE_STAGGER_MS
    │   │   │       ├── constants.test.ts
    │   │   │       ├── lib.ts             # getWaveDelay(index, count, direction)
    │   │   │       └── lib.test.ts
    │   │   └── AnimationTyping/
    │   │       ├── AnimationTyping.tsx  # анимация «печатной машинки» с мигающим курсором;
    │   │       │                          # режимы loop/start/showCursor/onComplete;
    │   │       │                          # визуальная часть aria-hidden, доступный текст — sr-only
    │   │       ├── AnimationTyping.css  # визуально скрытая доступная копия текста и курсор
    │   │       ├── AnimationTyping.test.tsx
    │   │       ├── index.ts             # реэкспорт AnimationTyping
    │   │       └── index.test.ts        # barrel-тест реэкспорта
    │   ├── ButtonIconWithLink/
    │   │   ├── ButtonIconWithLink.tsx  # кнопка с иконкой
    │   │   ├── ButtonIconWithLink.test.tsx
    │   │   ├── index.ts         # реэкспорт ButtonIconWithLink
    │   │   ├── index.test.ts    # barrel-тест реэкспорта
    │   │   └── styles.css
    │   ├── Footer/
    │   │   ├── Footer.tsx       # подвал (копирайт)
    │   │   ├── Footer.test.tsx
    │   │   ├── index.ts         # реэкспорт Footer
    │   │   ├── index.test.ts    # barrel-тест реэкспорта
    │   │   └── styles.css
    │   ├── Header/
    │   │   ├── Header.tsx       # шапка (OrbsTitle + AnimationTyping)
    │   │   ├── Header.test.tsx
    │   │   ├── index.ts         # реэкспорт Header
    │   │   ├── index.test.ts    # barrel-тест реэкспорта
    │   │   ├── OrbsTitle.tsx    # заголовок с анимацией падения букв (Web Animations API)
    │   │   ├── OrbsTitle.css
    │   │   ├── OrbsTitle.test.tsx
    │   │   ├── OrbsTitle.nullRef.test.tsx  # защитная ветка без привязанного ref
    │   │   ├── styles.css
    │   │   └── header-bg.webp
    │   └── Navbar/
    │       ├── index.ts         # реэкспорт Navbar и UI/ButtonToggleDarkMode
    │       ├── index.test.ts    # barrel-тест реэкспортов Navbar
    │       ├── Navbar.tsx       # навигация (логотип, ссылки, переключатель темы)
    │       ├── Navbar.test.tsx
    │       ├── styles.css
    │       ├── icons/
    │       │   └── gitHub.svg
    │       └── UI/
    │           ├── ButtonToggleDarkMode.tsx  # переключатель тёмной темы
    │           ├── ButtonToggleDarkMode.css
    │           ├── ButtonToggleDarkMode.test.tsx
    │           ├── colorMode.css  # CSS-переменные светлой/тёмной темы
    │           ├── moon.svg
    │           └── sun.svg
    ├── pages/                   # барреля pages/index.ts нет: App импортирует страницы
    │   │                        # напрямую, чтобы ленивые чанки разделились
    │   ├── Home.tsx             # главная (Header + навыки)
    │   ├── Home.test.tsx
    │   ├── Contacts/
    │   │   ├── index.ts         # реэкспорт страницы
    │   │   ├── index.test.ts    # barrel-тест реэкспорта
    │   │   ├── Contacts.tsx     # страница контактов (поочерёдный набор значений)
    │   │   ├── Contacts.types.ts  # типы ContactItem, ContactLink
    │   │   ├── Contacts.test.tsx
    │   │   ├── model/
    │   │   │   ├── constants.ts   # локальные константы (CONTACTS_LIST)
    │   │   │   └── constants.test.ts
    │   │   └── UI/
    │   │       ├── ContactItem.tsx    # элемент списка контактов с «печатной машинкой»
    │   │       ├── ContactItem.test.tsx
    │   │       ├── EmailIcon.tsx      # иконка email
    │   │       ├── EmailIcon.test.tsx
    │   │       ├── TelegramIcon.tsx   # иконка Telegram
    │   │       ├── TelegramIcon.test.tsx
    │   │       ├── index.ts
    │   │       └── index.test.ts      # barrel-тест реэкспорта
    │   ├── Project/
    │   │   ├── index.ts         # реэкспорт страницы
    │   │   ├── index.test.ts    # barrel-тест реэкспорта
    │   │   ├── Project.tsx      # страница проекта (обложка — секция mouse-parallax)
    │   │   ├── Project.test.tsx
    │   │   ├── styles.css
    │   │   └── model/
    │   │       ├── constants.ts   # локальные константы (BUTTON_GRADIENT)
    │   │       ├── constants.test.ts
    │   │       ├── lib.ts         # findProjectById(id)
    │   │       └── lib.test.ts
    │   ├── Projects/
    │   │   ├── index.ts         # реэкспорт Projects, Project и ProjectsSlider (UI)
    │   │   ├── index.test.ts    # barrel-тест реэкспортов
    │   │   ├── Projects.tsx     # страница списка проектов
    │   │   ├── Projects.styles.css
    │   │   ├── Projects.types.ts  # тип ProjectsSection
    │   │   ├── Projects.test.tsx
    │   │   └── UI/
    │   │       ├── index.ts       # баррель Project и ProjectsSlider
    │   │       ├── index.test.ts  # barrel-тест реэкспортов
    │   │       ├── Project.tsx    # карточка проекта
    │   │       ├── Project.css
    │   │       ├── Project.test.tsx
    │   │       ├── ProjectsSlider.tsx    # лента проектов с бесконечной прокруткой
    │   │       ├── ProjectsSlider.css
    │   │       ├── ProjectsSlider.test.tsx
    │   │       └── model/
    │   │           ├── constants.ts  # DEFAULT_SHADOW_COLOR, INNER_SHADOW_COLOR_DARK
    │   │           ├── constants.test.ts
    │   │           ├── lib.ts        # normalizePosition — нормализация позиции ленты
    │   │           └── lib.test.ts
    │   └── NotFound/
    │       ├── index.ts         # реэкспорт страницы
    │       ├── index.test.ts    # barrel-тест реэкспорта
    │       ├── NotFound.tsx     # страница 404
    │       ├── NotFound.test.tsx
    │       └── styles.css
    └── shared/
        ├── assets/
        │   ├── img/
        │   │   ├── projects/        # изображения проектов (WebP: X, X-big, X-big-sm)
        │   │   └── testProjects/    # изображения тестовых заданий (те же размеры)
        │   └── icons/
        │       └── skill-tiles/     # серые SVG-плитки навыков с прозрачным логотипом
        ├── data/
        │   └── projects.json    # данные проектов и тестовых заданий
        ├── constants/
        │   ├── index.ts         # реэкспорт констант
        │   ├── index.test.ts    # barrel-тест реэкспортов
        │   ├── projects.ts      # projects.json → projects, projectsList, testTasksList,
        │   │                    # resolveImage (путь картинки через import.meta.glob)
        │   ├── projects.test.ts
        │   ├── seo.ts           # SITE_URL (из VITE_SITE_URL), SITE_NAME, PAGES,
        │   │                    # THEME_COLORS, STATIC_PAGES, NOT_FOUND_PAGE
        │   ├── seo.test.ts      # тесты seo-констант
        │   ├── siteUrl.ts       # DEFAULT_SITE_URL, normalizeSiteUrl, resolveSiteUrl
        │   ├── siteUrl.test.ts  # тесты нормализации и валидации адреса сайта
        │   ├── social.ts        # GITHUB_PROFILE_URL — ссылка на профиль GitHub
        │   └── social.test.ts   # тест константы профиля GitHub
        ├── lib/
        │   ├── index.ts         # реэкспорт утилит
        │   ├── index.test.ts    # barrel-тест реэкспортов
        │   ├── jsonLd.ts        # JSON-LD: Person/WebSite, CollectionPage, CreativeWork,
        │   │                    # BreadcrumbList и сериализация для script-тега
        │   ├── jsonLd.test.ts
        │   ├── text.ts          # getLetters, replaceSpaceWithNbsp
        │   ├── text.test.ts
        │   ├── url.ts           # isSafeHttpUrl: http(s)-URL без логина, пароля и
        │   │                    # управляющих символов
        │   ├── url.test.ts
        │   ├── validateProjects.ts # validateProjects: проверка projects.json на сборке и клиенте
        │   └── validateProjects.test.ts
        └── types/
            ├── index.ts         # реэкспорт типов
            └── types.ts         # DarkMode, ProjectSection, ProjectItem
```

## SEO и мета-теги

`robots.txt`, `sitemap.xml` и per-page мета-теги — сгенерированные артефакты сборки, а не статика:
в `public/` их нет, всё создаёт плагин [`vite-plugins/seo.ts`](./vite-plugins/seo.ts) (`seo-prerender`,
выполняется после сборки, `closeBundle`):

- для каждой страницы из `STATIC_PAGES` (`src/shared/constants/seo.ts`) создаёт
  `dist/<path>/index.html`, подставляя на место маркера `<!--seo-head-->` из шаблона
  `title`, `description`, `robots`, `canonical`, Open Graph и Twitter Cards — чтобы
  краулеры, не выполняющие JavaScript, видели правильные метаданные;
- для каждого проекта и тестового задания из `src/shared/data/projects.json` создаёт
  `dist/project/<id>/index.html` с заголовком `<title>{title} — Portfolio</title>`,
  описанием `Skills: …` и canonical на `/project/<id>`. Поэтому прямой заход
  `/project/15` работает на статическом хостинге без SPA-fallback;
- пишет `dist/404.html` — статическую 404-страницу с `noindex` и без canonical,
  а также `dist/_redirects` (`/* /404.html 404`) для Netlify и Cloudflare Pages;
- пишет `dist/_headers` для Netlify и Cloudflare Pages с теми же security-заголовками,
  что и в Nginx, причём SHA-256-хеш inline-скрипта темы считается из `index.html` при сборке;
- пишет `dist/robots.txt` (со ссылкой на sitemap) и `dist/sitemap.xml`, куда входят
  как индексируемые статические страницы, так и все страницы проектов. `<lastmod>`
  выводится только при явно заданной дате изменения контента (`lastmod` у страниц
  в `PAGES` и `updatedAt` у проектов в `projects.json`, формат `YYYY-MM-DD`): дата
  сборки не используется, чтобы не давать поисковикам недостоверный сигнал.

Для Nginx в репозитории лежит пример [`deploy/nginx.conf.example`](./deploy/nginx.conf.example)
с `try_files $uri $uri/ =404`, `error_page 404 /404.html`, `server_tokens off;`,
редиректом HTTP → HTTPS (для терминации TLS на самом Nginx), gzip-сжатием текстовых
ресурсов и security-заголовками (`Content-Security-Policy`, `X-Content-Type-Options`,
`X-Frame-Options`, `Referrer-Policy`, HSTS, `Permissions-Policy`,
`Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`). Шрифты DM Sans (400/500/700),
Poppins (400/500/700) и Raleway (100) self-hosted в `src/assets/fonts/` и подключаются
через `src/assets/styles/fonts.css`; Google Fonts не загружается браузером и не используется
как runtime-зависимость. Vite включает WOFF2 в `dist/assets/`. В CSP разрешены собственные
скрипты, стили, шрифты и изображения (`style-src 'self'`,
`font-src 'self'`, `img-src 'self' data:`); `connect-src 'none'` соответствует отсутствию
API/fetch. Также явно заданы `manifest-src 'self'`, `media-src 'none'`,
`worker-src 'none'`, `frame-src 'none'`, `object-src 'none'`, `base-uri 'self'`,
`form-action 'self'` и `frame-ancestors 'none'`. Inline-скрипт темы из `index.html`
разрешён по SHA-256-хешу. В `style-src` нет `'unsafe-inline'`: React и framer-motion
ставят стили через CSSOM (`element.style.setProperty`), что CSP не ограничивает;
регрессию (появление `<style>` или атрибута `style` в разметке) ловит `e2e/csp.e2e.ts`.
При изменении скрипта хеш в CSP нужно пересчитать в трёх местах:
`deploy/nginx.conf.example`, `vercel.json` и в `_headers` (последний генерируется
автоматически из `index.html` при сборке); совпадение CSP и хеша в Nginx и `vercel.json`
проверяет `scripts/nginx-conf.test.mjs`.

Те же заголовки применяются на других хостингах:

- **Netlify / Cloudflare Pages** — сгенерированный `dist/_headers` (хеш скрипта темы
  подставляется при каждой сборке, поэтому обновлять его вручную не нужно);
- **Vercel** — блок `headers` в корневом [`vercel.json`](./vercel.json) (CSP с тем же
  хешем, что в Nginx; при изменении inline-скрипта темы обновите хеш и прогоните
  `scripts/nginx-conf.test.mjs`).

**GitHub Pages** не позволяет задавать собственные response-заголовки, поэтому CSP и
остальные security-заголовки там не применяются (для GitHub Pages используется
`dist/404.html`). Если нужны заголовки, перед Pages ставят CDN/прокси (например,
Cloudflare) либо переносят прод на Nginx/Vercel/Netlify/Cloudflare Pages; для SPA-маршрутов,
которых ещё нет в пререндере, `404.html` отдаётся с кодом 404, а приложение внутри
показывает `NotFound`.

Клиентские метаданные (для SPA-переходов и цветных страниц) обновляет
`src/hooks/useDocumentMeta.ts`: `upsertMeta`/`upsertCanonical` управляют `<meta>` и
`<link>` в `<head>`, а `App.tsx` выставляет `theme-color` под выбранную тему
(`THEME_COLORS` в `src/shared/constants/seo.ts`). В `og:type` для обычных страниц
выводится `website`, а для страниц проектов — `article` (поле `ogType` в `PageMeta`
и `DocumentMeta`). Для превью ссылок в Telegram и
соцсетях выводятся `og:image` и Twitter Cards (`twitter:card=summary_large_image`,
`twitter:title`, `twitter:description`, `twitter:image`) с абсолютным URL
`${SITE_URL}/og-image.png`; параметры изображения (`OG_IMAGE` — путь, 1200×630, тип и alt)
заданы в `src/shared/constants/seo.ts`, а сам файл лежит в `public/og-image.png`.

Структурированные данные JSON-LD (`<script type="application/ld+json">`) строят утилиты
из `src/shared/lib/jsonLd.ts`; их одинаково используют SEO-плагин при сборке и
`useDocumentMeta` на клиенте:

- главная — `Person` и `WebSite`;
- `/projects` — `CollectionPage` и `BreadcrumbList` (`Home → Projects`);
- `/project/:id` — `CreativeWork` (название, навыки, ссылки GitHub/Live Demo) и
  `BreadcrumbList` (`Home → Projects → проект`);
- noindex-страницы (`/contacts`, 404) JSON-LD не выводят, а при SPA-переходе на них
  разметка прошлой страницы удаляется; при переходе между индексируемыми страницами
  тег обновляется без дубликатов. Символ `<` при сериализации экранируется (`\u003c`),
  чтобы JSON не мог закрыть `</script>`.

> В `src/shared/constants/siteUrl.ts` задан продовый адрес сайта по умолчанию —
> `https://portfolio-react.layero.app` (`DEFAULT_SITE_URL`). Его можно переопределить
> переменной окружения `VITE_SITE_URL` (например, в настройках Vercel): адрес
> приводится к каноническому виду (`origin + pathname` без завершающего слэша) и
> проверяется при сборке — пробелы/управляющие символы, не-HTTP(S) протокол,
> учётные данные, query и hash отклоняются с ошибкой. А canonical,
> `og:url`, `og:image`, `twitter:image`, `robots.txt` и `sitemap.xml` используют один и тот же `SITE_URL`.

## Контент: данные и изображения

- Проекты и тестовые задания хранятся в `src/shared/data/projects.json`
  (поле `updatedAt` задаёт дату последнего изменения для `<lastmod>` в `sitemap.xml`).
  `src/shared/constants/projects.ts` мапит его в `ProjectItem`, а URL картинок
  разрешает через экспортируемую функцию `resolveImage` (по `import.meta.glob`
  из `src/shared/assets/img/**/*.webp`). Существование файлов изображений проверяет
  build-плагин `vite-plugins/seo.ts` при сборке, поэтому опечатка в имени файла
  (даже проходящая по шаблону пути) роняет `vite build`, а не даёт битую картинку
  на сайте; `resolveImage` в рантайме остаётся дополнительной защитой.
- `projects.json` валидируется общим модулем `src/shared/lib/validateProjects.ts`
  и на клиенте (`src/shared/constants/projects.ts`), и на сборке (`vite-plugins/seo.ts`):
  проверяются уникальные положительные `id`, `section` (`project`/`testTask`),
  непустые `title` и `skills` разумной длины, шаблон путей изображений
  `projects|testProjects/*.webp`, строгий цвет `background` (`#rgb`, `#rrggbb`,
  `rgb(r, g, b)`), `https`-ссылки `gitHubLink`/`liveDemo` без логина и пароля,
  а также формат `updatedAt` (`YYYY-MM-DD`, существующая дата). Ошибка содержит
  путь к файлу, имя поля и индекс записи и останавливает сборку. На сборке
  дополнительно проверяется существование файлов `img`/`bigImg`/`bigImgSmall`
  в `src/shared/assets/img` (сообщение вида
  `...: image file not found for <field> at index N: <path>`).
  `ButtonIconWithLink` дополнительно проверяет `href` через `isSafeHttpUrl` и не
  выводит ссылку для небезопасных схем (`javascript:`, `data:` и т. п.).
- Изображения — WebP трёх размеров: превью для списка (≤ 600px), обложка проекта
  (1200px) и её уменьшенная версия (800px); обе версии обложки подключены в `srcset`.
- Конвертация из исходных JPG (для каталогов `projects/` и `testProjects/`) —
  `bash scripts/optimize-images.sh`; нужен ffmpeg с libwebp, исходные JPG не удаляются.

## Слайдер проектов

`ProjectsSlider` автоматически переключает слайды каждые 5 секунд, но уважает
доступность:

- при системной настройке `prefers-reduced-motion: reduce` автопрокрутка
  не запускается, а переходы ленты отключаются через CSS (`usePrefersReducedMotion`
  следит за сменой настройки без перезагрузки страницы);
- под точками есть кнопка «Pause/Play slideshow» — механизм паузы по WCAG 2.2.2;
  явная пауза сохраняется при ручном листании;
- автопрокрутка также приостанавливается, пока клавиатурный фокус находится
  на карточке проекта;
- для одного проекта кнопка паузы не выводится, потому что вращать нечего;
- слайдер размечен как именованный лендмарк нативным `<section>` (неявная роль
  `region` благодаря `aria-label`) с `aria-roledescription="carousel"` и
  `aria-label` из заголовка секции (`Projects` передаёт `section.title`), поэтому
  его можно найти в списке областей страницы; явный `role="region"` на `div`
  не используется (SonarQube S6819);
- смена слайда при ручном листании (стрелки, точки) объявляется скринридеру через
  live-регион `role="status"` (`aria-live="polite"`) — например, «Slide 2 of 3:
  Beta. Skills: Vue, Pinia» (текст собирает `getSlideAnnouncement` в
  `src/pages/Projects/model/lib.ts`). Автопрокрутка намеренно не озвучивается:
  иначе новый проект читался бы каждые 5 секунд. Видимый блок «Project/Skills»
  и live-регион обновляются из одного состояния активного слайда.

Поведение слайдера: в DOM одновременно живёт только окно из пяти карточек
вокруг текущего слайда (видимые текущая и две соседние, плюс по одной скрытой
`inert`-карточке с каждой стороны для плавного въезда), а не список проектов,
повторённый трижды. Позиция — целое число шагов без нормализации в середину:
соседние переходы анимируются CSS-свойством `translate` каждой карточки, а
далёкий переход по точке применяется мгновенно без промежуточных карточек.
Положение карточек в окне задаёт `WINDOW_RADIUS` (`ProjectsSlider.tsx`).

Поведение проверяют `src/pages/Projects/UI/ProjectsSlider.test.tsx`,
`src/pages/Projects/model/lib.test.ts`, `src/hooks/usePrefersReducedMotion.test.ts`
и e2e-тесты в `e2e/routes.e2e.ts`.

## Фон с иконками навыков

`SkillBackground` — фиксированный декоративный слой под контентом. На нём разложены
SVG-плитки всех навыков из `projects.json`: серые квадраты со скруглёнными углами,
логотип внутри вырезан прозрачностью. Иконки падают постоянно — даже когда пользователь
двигает мышью, — покачиваясь на ±30 градусов; уйдя целиком за нижнюю границу, иконка
возвращается сверху в новом месте по горизонтали (с запасом на поворот) и снова
появляется из-за верхнего края.
Движение мыши смещает весь слой только влево или вправо, без вертикального сдвига,
и в 20 раз медленнее курсора (`getParallaxOffset`, коэффициент `1 / 20`). На тач-экранах
и при `prefers-reduced-motion: reduce` анимация отключается (`usePrefersReducedMotion`
реагирует на смену настройки без перезагрузки). Слой имеет
`pointer-events: none` и `aria-hidden`, поэтому не мешает кликам и скринридерам.
Кадры анимации снега троттлятся до ~30 FPS (`SNOW_FRAME_INTERVAL_MS`), а для слоя и
плиток задан `will-change: transform` (сбрасывается при `prefers-reduced-motion`),
поэтому на 120/144 Гц стили не пересчитываются на каждом кадре.

## Mouse-parallax на странице проекта

Обложка проекта на странице `/project/:id` — секция mouse-parallax (структура и стили
по образцу: контейнер `.mouse-parallax` с `overflow: hidden` и слой-обложка
`.mouse-parallax-bg` — `<img>` размером 110%×110% с `object-fit: cover` и переходом
`all 0.5s ease-out`). Изображение получает `src` с полной версией, `srcset` из
уменьшенной (800w) и полной (1200w) версий и `sizes`, поэтому браузер сам выбирает
подходящий файл под ширину экрана и плотность пикселей; при смене проекта атрибуты
обновляются без перезагрузки страницы. Один обработчик `mousemove` на `window` двигает
все секции параллакса на странице синхронно — `translate(-(x * 3.125)rem, -(y * 3.125)rem)`.
Расчёт transform вынесен в чистую функцию `getParallaxTransform`
(`src/pages/Project/model/lib.ts`), амплитуда — константа `MOUSE_PARALLAX_SHIFT_REM`
(3.125rem, эквивалент 50px). Подписка снимается при размонтировании, а при
`prefers-reduced-motion: reduce` параллакс не включается (`usePrefersReducedMotion`
следит за сменой настройки без перезагрузки). Обложка декоративна
(`alt=""` и `aria-hidden="true"`), а её загрузка отслеживается по `onLoad` самого
`<img>` и запускает анимацию появления контейнера — отдельная предзагрузка через
`new Image()` не нужна.

## Активный пункт навигации

Ссылки хедера — `NavLink` из React Router: активный маршрут получает
`aria-current="page"` и класс `nav-list__link--active`. Активный пункт выглядит
так же, как ссылка под курсором (инвертированные цвета, верхняя/нижняя линии
и заливка со скруглёнными углами), но без фиолетового подчёркивания и без
анимации при наведении. `Home` активен только на `/`, `Projects` — на `/projects`
и вложенных путях (`/projects/...`), `Contacts` — на `/contacts`.
При клавиатурной навигации у ссылок видна рамка `:focus-visible`.
Визуальные состояния (включая отсутствие дрожания hover у краёв) проверяет
`e2e/navbar-active-link.e2e.ts`.

## Как перенесён проект (CRA → Vite)

| Что                                              | Как                                                                                                                    |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `src/index.tsx`                                  | → `src/main.tsx`; удалён `reportWebVitals`, импорт `main.css` перенесён сюда                                           |
| `public/index.html`                              | → `index.html` в корне; `%PUBLIC_URL%` заменён на корневые пути, добавлен `<script type="module" src="/src/main.tsx">` |
| `public/manifest.json`                           | обновлён (name/short_name «Portfolio»)                                                                                 |
| `src/react-app-env.d.ts`                         | → `src/vite-env.d.ts` (`/// <reference types="vite/client" />`)                                                        |
| `src/setupTests.ts`                              | `@testing-library/jest-dom/vitest` + мок `window.matchMedia` (jsdom его не реализует)                                  |
| `src/App.test.tsx`                               | переписан с CRA-заглушки на реальный контент (Vitest)                                                                  |
| `src/reportWebVitals.ts`                         | удалён (вместе с зависимостью `web-vitals`)                                                                            |
| `.babelrc.json`, `.storybook/`, `.eslintrc.json` | не переносятся                                                                                                         |

### Файлы из git-submodule `src/stories`

Приложение импортировало рабочие файлы из Storybook-submodule. Они перенесены в `src/`,
а сам submodule **не переносится** (Storybook в проекте отсутствует полностью):

| Было (в `src/stories/`)                     | Стало (в `src/`)                                                  |
| ------------------------------------------- | ----------------------------------------------------------------- |
| `utils/ScrollToTop.tsx`                     | `components/ScrollToTop/ScrollToTop.tsx`                          |
| `components/Animations/AnimationScale3d`    | `components/Animations/AnimationScale3d`                          |
| `components/Animations/AnimationText`       | `components/Animations/AnimationText` (удалён как неиспользуемый) |
| `components/Buttons/ButtonIconWithLink`     | `components/ButtonIconWithLink`                                   |
| `utils/customHooks/useLocalStorage.ts`      | `store/darkModeStore.ts` (persist-middleware)                     |
| `utils/detectDarkMode.ts`                   | `store/darkModeStore.ts` (`getInitialDarkMode`)                   |
| `assets/css/animations/pulse-animation.css` | `assets/styles/pulse-animation.css`                               |
| `assets/images/icons/gitHub-black.svg`      | `assets/icons/gitHub-black.svg`                                   |
| `assets/images/icons/live-demo-icon.svg`    | `assets/icons/live-demo-icon.svg`                                 |

Все импорты переписаны; в `src/` нет упоминаний `stories`/`storybook`.

> Отдельных хуков `useLocalStorage` и `detectDarkMode` в проекте нет: логика выбора и
> хранения темы перенесена в zustand-стор [`src/store/darkModeStore.ts`](./src/store/darkModeStore.ts)
> (persist-middleware сохраняет выбор в `localStorage`, а `getInitialDarkMode()` определяет
> начальную тему). Начальный класс темы выставляет inline-скрипт в [`index.html`](./index.html)
> до первой отрисовки — чтобы не было вспышки неверной темы (FOUC).

### Адаптация под React 19

- У двух компонентов (`AnimationScale3d`, `ButtonIconWithLink`) удалён
  `Component.defaultProps` (в React 19 он не работает для функциональных компонентов);
  значения по умолчанию перенесены в параметры деструктуризации.
- `React.CSSProperties` / `React.ReactNode` / `React.Dispatch` заменены на явные импорты типов из `react`.

### Замена Recoil → zustand

`recoil@0.7.7` (последняя версия) несовместим с React 19: он обращается к удалённому
`react.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED`, из-за чего падают и браузер,
и тесты. По запасному плану из docs/archive/MIGRATION_PLAN.md состояние тёмной темы переведено на
**zustand**. Затронутые файлы: `src/store/darkModeStore.ts`,
`src/components/Navbar/UI/ButtonToggleDarkMode.tsx`, `src/pages/Projects/UI/Project.tsx`,
`src/App.tsx` (убран `RecoilRoot`). Функциональность тёмной темы сохранена:
переключение кнопкой, сохранение в `localStorage`. По умолчанию включена тёмная тема,
системная схема не учитывается.

## Авто-волна заголовков

Заголовок страницы «Contacts» (`h1`) и заголовки секций «Projects» и «Test Tasks»
(`h2`) на `/projects` рендерит общий компонент
`AnimatedTitle` (`src/components/Animations/AnimatedTitle`). На `/projects` при этом есть
визуально скрытый `h1` «Projects» (`.projects-list__page-title`), чтобы у страницы была
корректная иерархия заголовков без изменения дизайна. Каждая буква — отдельный
`AnimationScale3d` с эффектом «rubber band». Буквы декоративные (`aria-hidden`),
а корректный accessible name заголовка задаётся через `aria-label={title}`
(как в `OrbsTitle`) — иначе скринридер читает заголовок по одной букве.
Помимо анимации по наведению мыши,
каждые `TITLE_WAVE_INTERVAL_MS` (10 секунд) заголовок автоматически запускает
«волну»: в волне участвует каждая буква заголовка (включая пробелы в многословных
заголовках вроде «TEST TASKS»); нечётный тик — слева направо (от первой буквы к
последней), чётный — справа налево (от последней к первой). Задержка каждой буквы
считается чистой функцией `getWaveDelay` с шагом `TITLE_WAVE_STAGGER_MS` (60 мс).
В `AnimationScale3d` волновой эффект реагирует строго на счётчик тиков `playSignal`:
ровно один запуск на тик, ре-рендеры буквы (переключение флага `isPlaying`) не
перезапускают запланированную отложенную анимацию. При `prefers-reduced-motion: reduce`
автозапуск не включается, hover-поведение сохраняется; `usePrefersReducedMotion`
отслеживает смену настройки без перезагрузки.

Публичное API `AnimationScale3d` ограничено пропсами `children`, `decorative`,
`playSignal` и `waveDelay`. Неиспользуемые `startOnInit`, `transitionTimes` и `duration`
удалены (они применялись только в тестах), а keyframes и тайминги анимации зафиксированы
константами в `components/Animations/AnimationScale3d/model/constants.ts`.

> **Важно про единицы:** `transition.delay`/`transition.duration` у framer-motion
> задаются в **секундах**, а `waveDelay` приходит в миллисекундах — `AnimationScale3d`
> конвертирует их делением на 1000. Ранее delay передавался в мс «как есть»: буква
> с задержкой 60 мс получала анимацию с задержкой 60 секунд — в волне визуально
> двигались только буквы с нулевой задержкой (первая на нечётном тике, последняя на
> чётном), а навсегда «залипший» флаг `isPlaying` (его сбрасывает `onAnimationComplete`,
> который для отложенной на минуты анимации не срабатывает) полностью отключал hover.
> Реальное поведение анимации в браузере (WAAPI `getAnimations()` каждой буквы,
> направление волны и работоспособность hover после волн) проверяют e2e-тесты
> `e2e/title-wave.e2e.ts`.

## Анимация набора контактов

Значения контактов на странице `/contacts` набираются той же «печатной машинкой»
(`AnimationTyping`), что и подзаголовок «Full-Stack Developer» на главной, но без
удаления: после полного набора текст остаётся на экране. Страница хранит индекс
активного контакта (`activeIndex`) и запускает следующий элемент через колбэк
`onComplete` предыдущего. Пока контакт ещё не начался, его `AnimationTyping`
рендерит только доступную копию текста (`start={false}`), поэтому заголовки и
ссылки имеют корректные accessible name с самого начала; мигающий курсор
(`showCursor`) виден только у активного контакта и остаётся у последнего после
завершения всей последовательности. Для этого у `AnimationTyping` появились
пропсы `start`, `loop`, `showCursor` и `onComplete`; стили курсора перенесены в
`AnimationTyping.css`, чтобы он был доступен на любой странице. Поведение
проверяют `AnimationTyping.test.tsx`, `ContactItem.test.tsx`,
`Contacts.test.tsx` и `e2e/contacts-typing.e2e.ts`.

## Доступность (a11y)

Правила разметки (обязательны для нового кода и того что уже написан, см. также
[`docs/a11y-checklist.md`](./docs/a11y-checklist.md)):

- доступное имя элемента не дублирует соседний текст. Превью карточки проекта —
  декоративное (`alt=""`, имя даёт `<h3>`), иконки кнопок `ButtonIconWithLink`
  декоративны (имя даёт `buttonText`), у ссылки-логотипа имя задаёт `aria-label`
  на `<a>`, а иконка `alt="" aria-hidden="true"`;
- обложка проекта на `/project/:id` — декоративное изображение-слой (`alt=""`,
  `aria-hidden="true"`, без `role="img"`/`aria-label`): название уже озвучено в `<h1>`;
- в `AnimationTyping` анимированные символы и мигающий курсор скрыты
  (`aria-hidden="true"`), а стабильный текст выводится один раз в визуально
  скрытом `.animation-typing__sr-only`: скринридер не читает случайный обрывок
  фразы и не объявляет каждый набранный символ;
- `role="img"` получают только изображения, несущие информацию, которой нет в тексте
  (например, SVG-иконки контактов, где иконка заменяет видимый заголовок);
- при SPA-переходе фокус переносится на `h1` новой страницы: `ScrollToTop` после
  прокрутки к началу вызывает `focusPageHeading`, который при ленивой загрузке ждёт
  появления заголовка через `MutationObserver`. При первой загрузке фокус не трогается,
  заголовок получает `tabindex="-1"` вне tab-порядка, а `preventScroll` сохраняет
  позицию прокрутки. Поведение проверяют unit-тесты `ScrollToTop` и e2e-тесты
  в `e2e/routes.e2e.ts`.

Автоматическая проверка — `npm run test:a11y`: Playwright-тест `e2e/a11y.e2e.ts`
сканирует `/`, `/projects`, `/contacts` и две страницы проектов через axe-core
(только правила WCAG 2.0–2.2 уровней A/AA, без best-practice правил) и отдельно
проверяет, что карточка проекта имеет ровно одно доступное имя
(`toHaveAccessibleName(title)`) и декоративное превью. Перед сканом включается
`prefers-reduced-motion: reduce`, поэтому автопрокрутка слайдера и анимации не
влияют на результат. Ручная процедура (Tab-порядок, списки ссылок и заголовков
в NVDA/VoiceOver, масштаб 200 %) описана в
[`docs/a11y-checklist.md`](./docs/a11y-checklist.md).

## Тесты

Юнит-тесты запускаются через Vitest (`environment: jsdom`, `setupFiles: ./src/setupTests.ts`,
`pool: forks` и `maxWorkers: 2` — каждый тестовый файл в отдельном процессе, но не более
двух параллельно: при большем числе одновременно стартующих Node-процессов они периодически
падали с `SIGSEGV` на Node 24). `src/setupTests.ts` подключает матчеры
`@testing-library/jest-dom/vitest` и устанавливает управляемый мок `window.matchMedia`
(`src/test/matchMedia.ts`), необходимый для компонентов, читающих `prefers-reduced-motion`
в jsdom. Мок хранит `matches` по каждому медиазапросу, поддерживает подписки на событие
`change` через `addEventListener`/`removeEventListener` и сбрасывается между тестами.
Состояние задаётся утилитой `setMatchMedia(true)` (по умолчанию для
`(prefers-reduced-motion: reduce)`) — вместо
приведения типа `as MediaQueryList` в каждом тесте.

Все юнит-тесты проходят (включая barrel-тесты и тесты seo-плагина).
Покрытие по v8 на момент обновления README: **100%** statements /
**100%** branches / **100%** functions / **100%** lines; актуальные цифры после
каждого запуска печатает `npm run test:coverage`. В `test.coverage.include` файла
[`vite.config.ts`](./vite.config.ts) перечислены все исходники (`src/**/*.{ts,tsx}` и
`vite-plugins/**/*.ts`), поэтому файл, который не импортирован ни одним тестом, всё равно
попадает в знаменатель и не даёт «накрутить» покрытие. Исключена только тестовая
инфраструктура `src/setupTests.ts`. Порог зафиксирован в `test.coverage.thresholds`
на достигнутом уровне (100 по всем четырём метрикам): непокрытый новый код уронит
`npm run test:coverage`.

Новые тестовые файлы иконок страницы контактов: `src/pages/Contacts/UI/EmailIcon.test.tsx`
и `TelegramIcon.test.tsx` (рендер SVG и доступность).

| Модуль                                                                                                                                                                                           | Файл теста                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| `App` (маршрутизация, ленивые загрузчики)                                                                                                                                                        | `src/App.test.tsx`                                                     |
| точка входа (монтирование в `#root`, `StrictMode`)                                                                                                                                               | `src/main.test.tsx`                                                    |
| мок `window.matchMedia` (matches, событие `change`, подписки, сброс)                                                                                                                             | `src/test/matchMedia.test.ts`                                          |
| `AppErrorBoundary` (перехват ошибок, сброс по resetKeys)                                                                                                                                         | `src/components/AppErrorBoundary/AppErrorBoundary.test.tsx`            |
| `ErrorFallback` (экран ошибки и кнопка перезагрузки)                                                                                                                                             | `src/components/AppErrorBoundary/UI/ErrorFallback.test.tsx`            |
| `reloadPage` (делегирование перезагрузки)                                                                                                                                                        | `src/components/AppErrorBoundary/model/lib.test.ts`                    |
| `PageLoader` (индикатор загрузки Suspense)                                                                                                                                                       | `src/components/PageLoader/PageLoader.test.tsx`                        |
| баррель компонентов                                                                                                                                                                              | `src/components/index.test.ts`                                         |
| баррели `Header`, `Footer`, `PageLoader`, `ScrollToTop`, `SkillBackground`, `ButtonIconWithLink`, `AnimationScale3d`, `AnimationTyping`                                                          | `src/components/<Name>/index.test.ts`                                  |
| баррель `AppErrorBoundary`                                                                                                                                                                       | `src/components/AppErrorBoundary/index.test.ts`                        |
| баррель `Navbar`                                                                                                                                                                                 | `src/components/Navbar/index.test.ts`                                  |
| `Navbar`                                                                                                                                                                                         | `src/components/Navbar/Navbar.test.tsx`                                |
| `ButtonToggleDarkMode`                                                                                                                                                                           | `src/components/Navbar/UI/ButtonToggleDarkMode.test.tsx`               |
| `Footer`                                                                                                                                                                                         | `src/components/Footer/Footer.test.tsx`                                |
| `Header`                                                                                                                                                                                         | `src/components/Header/Header.test.tsx`                                |
| `ScrollToTop` (прокрутка и перенос фокуса на заголовок)                                                                                                                                          | `src/components/ScrollToTop/ScrollToTop.test.tsx`                      |
| `focusPageHeading` (фокус на `h1`, ожидание заголовка ленивой страницы)                                                                                                                          | `src/components/ScrollToTop/model/lib.test.ts`                         |
| `SkillBackground`                                                                                                                                                                                | `src/components/SkillBackground/SkillBackground.test.tsx`              |
| параллакс, снег и покачивание                                                                                                                                                                    | `src/components/SkillBackground/model/lib.test.ts`                     |
| константы `SkillBackground`                                                                                                                                                                      | `src/components/SkillBackground/model/constants.test.ts`               |
| `ButtonIconWithLink`                                                                                                                                                                             | `src/components/ButtonIconWithLink/ButtonIconWithLink.test.tsx`        |
| `AnimationScale3d`                                                                                                                                                                               | `src/components/Animations/AnimationScale3d/AnimationScale3d.test.tsx` |
| константы `AnimationScale3d` (keyframes и тайминги)                                                                                                                                              | `src/components/Animations/AnimationScale3d/model/constants.test.ts`   |
| `AnimationTyping` (печатная машинка, мигающий курсор, режимы `start`/`loop`/`showCursor`/`onComplete`)                                                                                           | `src/components/Animations/AnimationTyping/AnimationTyping.test.tsx`   |
| `Home`                                                                                                                                                                                           | `src/pages/Home.test.tsx`                                              |
| баррель страницы `Contacts`                                                                                                                                                                      | `src/pages/Contacts/index.test.ts`                                     |
| `Contacts`                                                                                                                                                                                       | `src/pages/Contacts/Contacts.test.tsx`                                 |
| `AnimatedTitle` (заголовки Contacts, Projects, Test Tasks)                                                                                                                                       | `src/components/Animations/AnimatedTitle/AnimatedTitle.test.tsx`       |
| баррель `AnimatedTitle`                                                                                                                                                                          | `src/components/Animations/AnimatedTitle/index.test.ts`                |
| `getWaveDelay` (волна заголовков)                                                                                                                                                                | `src/components/Animations/AnimatedTitle/model/lib.test.ts`            |
| `TITLE_WAVE_INTERVAL_MS` / `TITLE_WAVE_STAGGER_MS`                                                                                                                                               | `src/components/Animations/AnimatedTitle/model/constants.test.ts`      |
| `ContactItem` (`Contacts`)                                                                                                                                                                       | `src/pages/Contacts/UI/ContactItem.test.tsx`                           |
| баррель `Contacts/UI`                                                                                                                                                                            | `src/pages/Contacts/UI/index.test.ts`                                  |
| константы `Contacts`                                                                                                                                                                             | `src/pages/Contacts/model/constants.test.ts`                           |
| баррель страницы `Projects`                                                                                                                                                                      | `src/pages/Projects/index.test.ts`                                     |
| баррель `Projects/UI`                                                                                                                                                                            | `src/pages/Projects/UI/index.test.ts`                                  |
| `Projects`                                                                                                                                                                                       | `src/pages/Projects/Projects.test.tsx`                                 |
| `Project` (карточка)                                                                                                                                                                             | `src/pages/Projects/UI/Project.test.tsx`                               |
| `DEFAULT_SHADOW_COLOR` / `INNER_SHADOW_COLOR_DARK`                                                                                                                                               | `src/pages/Projects/UI/model/constants.test.ts`                        |
| `normalizePosition` (нормализация позиции ленты слайдера)                                                                                                                                        | `src/pages/Projects/model/lib.test.ts`                                 |
| баррель страницы `Project`                                                                                                                                                                       | `src/pages/Project/index.test.ts`                                      |
| `Project` (страница)                                                                                                                                                                             | `src/pages/Project/Project.test.tsx`                                   |
| `findProjectById` / `getParallaxTransform`                                                                                                                                                       | `src/pages/Project/model/lib.test.ts`                                  |
| `BUTTON_GRADIENT` / `MOUSE_PARALLAX_SHIFT_REM`                                                                                                                                                   | `src/pages/Project/model/constants.test.ts`                            |
| `NotFound` (404)                                                                                                                                                                                 | `src/pages/NotFound/NotFound.test.tsx`                                 |
| баррель страницы `NotFound`                                                                                                                                                                      | `src/pages/NotFound/index.test.ts`                                     |
| `useDocumentMeta` / `upsertMeta`                                                                                                                                                                 | `src/hooks/useDocumentMeta.test.ts`                                    |
| `usePrefersReducedMotion`                                                                                                                                                                        | `src/hooks/usePrefersReducedMotion.test.ts`                            |
| `darkModeStore` (zustand-стор, catch-ветки)                                                                                                                                                      | `src/store/darkModeStore.test.ts`                                      |
| `projects` / `projectsList` / `testTasksList` / `resolveImage`                                                                                                                                   | `src/shared/constants/projects.test.ts`                                |
| баррель констант                                                                                                                                                                                 | `src/shared/constants/index.test.ts`                                   |
| seo-константы и адрес сайта (`SITE_URL`, `DEFAULT_SITE_URL`, `PAGES`, …)                                                                                                                         | `src/shared/constants/seo.test.ts`, `siteUrl.test.ts`                  |
| баррель утилит                                                                                                                                                                                   | `src/shared/lib/index.test.ts`                                         |
| `getLetters` / `replaceSpaceWithNbsp`                                                                                                                                                            | `src/shared/lib/text.test.ts`                                          |
| `isSafeHttpUrl` (схемы, логин/пароль, пробельные и управляющие символы)                                                                                                                          | `src/shared/lib/url.test.ts`                                           |
| `validateProjects` (поля, дубли `id`, цвета, пути, ссылки, `updatedAt`)                                                                                                                          | `src/shared/lib/validateProjects.test.ts`                              |
| seo-плагин (`renderHead`, `renderRobots`, `renderSitemap`, `buildProjectPages`, `readProjects`, `renderRedirects`, `renderHeaders`, `getThemeScriptHash`, `buildSecurityHeaders`, `closeBundle`) | `vite-plugins/seo.test.ts`                                             |
| `serve-static` (`isInsideRoot`, `resolveFile`, `readStaticHeaders`, GET/HEAD, path traversal, 405, fallback 404, `_headers`)                                                                     | `scripts/serve-static.test.mjs`                                        |
| конфигурация Nginx и `vercel.json` (security-заголовки, CSP-хеш inline-скрипта темы, gzip, HTTP → HTTPS)                                                                                         | `scripts/nginx-conf.test.mjs`                                          |

Отдельно покрыты тестами защитные ветки и вспомогательные модули: `OrbsTitle`
(`src/components/Header/OrbsTitle.test.tsx` и `OrbsTitle.nullRef.test.tsx`), `SkillBackground`
без привязанного ref (`src/components/SkillBackground/SkillBackground.nullRef.test.tsx`),
поведение слайдера (`src/pages/Projects/UI/ProjectsSlider.test.tsx`), JSON-LD
(`src/shared/lib/jsonLd.test.ts`) и константа профиля GitHub
(`src/shared/constants/social.test.ts`).

Команда запуска (однократно):

```
npm run test:run
```

В watch-режиме — `npm test`, с отчётом покрытия — `npm run test:coverage`.

## E2E-тесты (Playwright)

`e2e/routes.e2e.ts` — smoke-тесты на собранном сайте: страница открывается, роутинг работает,
deep link открывается без SPA-навигации, неизвестные маршруты и id проекта дают 404,
тёмная тема применяется при загрузке и сохраняется после перезагрузки. Отдельно
проверяется управление фокусом: при первой загрузке фокус не перехватывается, а после
SPA-перехода по ссылке навбара, открытия карточки проекта и кнопки «назад» фокус
переходит на `h1` новой страницы. Uncaught
ошибки в консоли браузера считаются падением теста. Отдельные сценарии проверяют
inline-скрипт темы до первой отрисовки (невалидное значение в `localStorage` даёт тёмную
тему, сохранённая светлая — не добавляет класс `dark`, то есть нет FOUC), метаданные
страницы проекта (`title`, canonical, `description` с префиксом `Skills:`, Open Graph)
и `noindex, nofollow` для несуществующего id, а также прямой deep link на страницу проекта
с загрузкой отзывчивой обложки (`srcset`). Дополнительно через HTTP-запрос без выполнения JavaScript
проверяется, что страница проекта отдаётся как статический HTML с мета-тегами, а неизвестный
маршрут — как `404.html` с кодом 404. Ожидаемые домен, id, названия и заголовки берутся из
`SITE_URL`/`PAGES` и `src/shared/data/projects.json` (а не зашиты в тест), поэтому смена
домена через `VITE_SITE_URL` или правка данных проекта не ломают e2e.
Отдельные тесты проверяют доступность слайдера: он доступен как область с именем
секции (`<section>` с `aria-label`, `aria-roledescription="carousel"`), ручное
листание попадает в `role="status"` live-регион, а автопрокрутка этот регион не трогает.

`e2e/navbar-logo-spin.e2e.ts` — автоматическое вращение иконки GitHub: один оборот
на 360° против часовой стрелки каждые 5 секунд (WAAPI-анимация, выбирается из
`getAnimations()` фильтром по `CSSAnimation` и имени `logo-icon-spin`), остановка при
наведении и отключение при `prefers-reduced-motion: reduce`.

`e2e/navbar-active-link.e2e.ts` — активный пункт навбара: `aria-current="page"`
на текущем маршруте, инвертированные цвета как при hover, отсутствие фиолетового
подчёркивания, скруглённые углы, отсутствие анимации у активной ссылки и
стабильный hover у нижнего края (псевдоэлементы не участвуют в hit-testing).
Отдельный тест проверяет видимую рамку `:focus-visible` при навигации по Tab.

`e2e/reduced-motion-css.e2e.ts` — бесконечные CSS-анимации: `glow` у `.neon-text`
в шапке и `pulse-animation` у карточки проекта при наведении запускаются по умолчанию
и отключаются (`animation-name: none`) при `prefers-reduced-motion: reduce`.

`e2e/contacts-typing.e2e.ts` — поочерёдный набор контактов на `/contacts`:
оба значения (`Telegram`, `Email`) набираются полностью и остаются на экране
спустя время (без удаления, как на главной).

`e2e/fonts-loading.e2e.ts` — self-hosting шрифтов: HTML не содержит preconnect или ссылок
на `fonts.googleapis.com`/`fonts.gstatic.com`, собранный CSS содержит `@font-face` для
DM Sans, Poppins и Raleway, все локальные WOFF2 доступны со статусом 200 и
`Content-Type: font/woff2`, а браузер подтверждает загрузку каждого семейства и начертания
через `document.fonts`.

`e2e/csp.e2e.ts` — Content-Security-Policy на собранном сайте: заголовок из `dist/_headers`
запрещает inline-стили (`style-src 'self'`, без `'unsafe-inline'`) и разрешает только
inline-скрипт темы по хешу; на всех маршрутах (включая 404) нет ни одного события
`securitypolicyviolation` и сообщений CSP в консоли; inline-стили React и framer-motion
при этом применяются (transform плиток `SkillBackground` и `margin-bottom` на `/contacts`).

`e2e/a11y.e2e.ts` — доступность: axe-core сканирует `/`, `/projects`, `/contacts`
и две страницы проектов по правилам WCAG 2.0–2.2 уровней A/AA (best-practice правила
вроде `region` и `heading-order` исключены, чтобы скан не диктовал структуру страниц).
Перед сканом включается `prefers-reduced-motion: reduce`, поэтому автопрокрутка слайдера
и анимации не влияют на результат, а заодно проверяется их отключение. Отдельные тесты
проверяют доступный текст подзаголовка «печатной машинки» (в дереве доступности
`Full-Stack Developer` встречается один раз, визуальная часть `aria-hidden`) и имена
карточек: у видимой карточки проекта доступное имя ровно совпадает с заголовком
(`toHaveAccessibleName`), а превью имеет `alt=""` — регрессия с дублированием имени
(`alt={title}` + `<h3>`) падает.

`e2e/title-wave.e2e.ts` — реальное поведение авто-волны заголовка «Contacts» в браузере
(юнит-тесты framer-motion замоканы и анимацию не исполняют): через `getAnimations()` каждой
буквы проверяется, что на первом тике волны все 8 букв получают rubber-band WAAPI-анимацию
со задержками `index * TITLE_WAVE_STAGGER_MS` (0, 60, …, 420 мс, слева направо, допуск 1 мс
только на округление), на втором тике — зеркально (справа налево),
а после завершения волн hover по букве по-прежнему запускает анимацию (регрессия «залипшего»
флага `isPlaying`). Отдельный тест проверяет, что при `prefers-reduced-motion: reduce`
авто-волна не запускается.

```
npm run test:e2e   # сборка + playwright test --grep-invert @a11y
npm run test:a11y  # сборка + playwright test --grep @a11y
```

Тесты в `e2e/a11y.e2e.ts` помечены тегом `@a11y` в названии, поэтому два скрипта
не пересекаются: `test:a11y` запускает только axe-скан и проверку имён карточек,
`test:e2e` — все остальные спеки. Вместе они дают полный прогон Playwright без
двойного запуска a11y-тестов.

Playwright запускает `scripts/serve-static.mjs` на порту 4174 (см. `playwright.config.ts`)
и гоняет тесты в chromium (`workers: 4`, чтобы одновременный запуск браузеров не приводил
к падениям «Target crashed» и таймаутам запуска; локально — один повтор на случай такого
падения). Сервер не делает SPA-fallback: если `/project/15` открылся,
значит `dist/project/15/index.html` действительно был сгенерирован. Сервер также отдаёт
заголовки из `dist/_headers` (правило `/*`), поэтому e2e видят ту же CSP, что и на хостинге.
Поэтому e2e проверяют
поведение, близкое к GitHub Pages / Nginx, а не возможности `vite preview`.

Все тесты сразу (юнит + a11y + остальные e2e, именно это запускают хуки):

```
npm run test:all
```

## CI и Git-хуки

- `.github/workflows/ci.yml` — на Node из `.nvmrc`: `format:check` → `lint` →
  `typecheck` → `test:coverage` (в CI проверяются и пороги покрытия из `vite.config.ts`)
  → `build` → Playwright smoke-тесты (`npx playwright test` без фильтра — прогоняет
  все спеки, включая `a11y.e2e.ts`); при падении upload-ится playwright-отчёт.
  Браузеры Playwright кэшируются (`~/.cache/ms-playwright`, ключ по
  `package-lock.json`), а `concurrency` отменяет устаревшие прогоны для той же
  ветки/PR.
- Права токена ограничены (`permissions: contents: read`), версии действий закреплены
  на commit SHA, зависимости ставятся через `npm ci --ignore-scripts` (husky в CI не
  нужен), а после установки выполняются `npm audit --omit=dev --audit-level=high` и
  `npm audit --audit-level=high` — сборка падает при high/critical уязвимостях.
- `.github/dependabot.yml` — еженедельные PR на обновление npm-зависимостей
  (минорные и патч-обновления сгруппированы отдельно для prod/dev, мажорные выходят
  отдельными PR) и GitHub Actions. Мажорные обновления `eslint`, `@eslint/js` и
  `typescript` временно игнорируются, пока `eslint-plugin-import`,
  `eslint-plugin-react` и `typescript-eslint` не поддержат ESLint 10 и TypeScript 7.
- Pre-commit хук (`husky` + `lint-staged`): для `*.{ts,tsx}` — `eslint --fix` и
  `prettier --write`; для js/mjs/cjs/css/scss/json/md/html — `prettier --write`. После этого
  последовательно запускаются `npm run test:run`, `npm run test:a11y` (axe-скан по
  WCAG A/AA) и `npm run test:e2e` (остальные Playwright-спеки) — то же, что
  `npm run test:all`, но шаги перечислены явно. Коммит блокируется при любом падении.
  Для e2e локально нужен браузер: `npx playwright install chromium` (в CI он ставится
  отдельным шагом). Хук занимает заметное время; при необходимости его можно обойти
  через `git commit --no-verify`.
- Pre-push хук (`.husky/pre-push`) — полный прогон качества перед отправкой ветки:
  последовательно (с остановкой на первой ошибке, `set -e`) запускаются `npm run lint`,
  `npm run typecheck`, `npm run format:check`, `npm run test:run`, `npm run test:a11y`
  и `npm run test:e2e`. Каждый из двух e2e-скриптов сам делает сборку (`npm run build`),
  поэтому сборка выполняется дважды — отдельный `build` в хуке не нужен. Все команды
  только проверяют код — ничего не исправляют и не форматируют. Отличие от pre-commit:
  pre-commit — быстрый `lint-staged` и тесты после него, pre-push — полный прогон по
  всему проекту, так как push отправляет всю ветку. Обойти хук можно через
  `git push --no-verify`.
- Хуки активируются автоматически: в `package.json` есть `"prepare": "husky"`, и npm
  выполняет его после `npm install` / `npm ci`. Husky прописывает локальный
  `core.hooksPath = .husky/_` и генерирует обёртки в `.husky/_/` — эта папка не
  коммитится (в `.gitignore`) и создаётся заново в каждом клоне. В git хранится только
  сами `.husky/pre-commit` и `.husky/pre-push`, поэтому хуки работают у всех разработчиков.
- Если зависимости ставились с `--ignore-scripts`, хук не активируется — выполните
  `npm run prepare` вручную (или переустановите зависимости обычным `npm install`).

## Лицензия

Проект является личным портфолио; используемые шрифты и изображения принадлежат их владельцам.
