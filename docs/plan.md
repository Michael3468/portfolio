# Анализ проекта Portfolio и рекомендации по улучшению

Анализ выполнен в два подэтапа (архитектура/требования и качество/тесты/a11y/SEO/производительность), только read-only, без изменений кода. Ниже — сводный отчёт с приоритизированными рекомендациями.

## 4. Тесты

- **Хрупкие e2e:** зашитый `example.com`/id/заголовки ([`routes.e2e.ts`](e2e/routes.e2e.ts:250)), `getAnimations()[0]` без фильтра ([`navbar-logo-spin.e2e.ts`](e2e/navbar-logo-spin.e2e.ts:16)), допуск ±60 мс ([`title-wave.e2e.ts`](e2e/title-wave.e2e.ts:81)). _(Medium)_
- **Неполный barrel-тест** [`components/index.test.ts`](src/components/index.test.ts:14) — не проверяет `AppErrorBoundary`, `PageLoader`, `AnimationTyping`. _(Low)_

## 5. Доступность (a11y)

- **Нет `<h1>` на `/projects`** — заголовки секций только `h2` ([`Projects.tsx`](src/pages/Projects/Projects.tsx:64)). _(High)_
- **Автоплей слайдера** ([`ProjectsSlider.tsx`](src/pages/Projects/UI/ProjectsSlider.tsx:104)) игнорирует `prefers-reduced-motion`, нет кнопки паузы; в [`ProjectsSlider.css`](src/pages/Projects/UI/ProjectsSlider.css:1) нет `@media (prefers-reduced-motion)`. _(High, WCAG 2.2.2)_
- **Изменение информации слайдера не озвучивается** — нет `aria-live`/`role="region"` ([`ProjectsSlider.tsx`](src/pages/Projects/UI/ProjectsSlider.tsx:192)). _(Medium)_
- **Бесконечные CSS-анимации без reduced-motion:** [`pulse-animation.css`](src/assets/styles/pulse-animation.css:1), `.neon-text` в [`Header/styles.css`](src/components/Header/styles.css:55). _(Medium)_
- **Дублирование доступного имени:** `alt={title}` рядом с `<h3>` ([`Project.tsx`](src/pages/Projects/UI/Project.tsx:104)); `altText` + видимый текст ([`Project.tsx`](src/pages/Project/Project.tsx:160)); `aria-label` + `alt` в [`Navbar.tsx`](src/components/Navbar/Navbar.tsx:22). Декоративным изображениям — `alt=""`. _(Medium)_
- **Анимированный текст без `aria-hidden`/`aria-live`** ([`AnimationTyping/index.tsx`](src/components/Animations/AnimationTyping/index.tsx:93)). _(Medium)_
- **Фокус не переносится при SPA-навигации** ([`ScrollToTop/index.tsx`](src/components/ScrollToTop/index.tsx:17)). _(Medium)_

## 6. SEO

- **`SITE_URL = 'https://example.com'`** ([`seo.ts`](src/shared/constants/seo.ts:5), TODO на строке 3) «протекает» в canonical, `og:url`, `sitemap.xml`, `robots.txt`, [`useDocumentMeta`](src/hooks/useDocumentMeta.ts:70) и тесты. _(Critical)_ → задавать через env (`VITE_SITE_URL`) с валидацией в CI.
- **Нет `og:image` и Twitter Cards** ([`renderHead()`](vite-plugins/seo.ts:126), [`useDocumentMeta`](src/hooks/useDocumentMeta.ts:80)) — превью без картинки. _(High)_
- **Нет JSON-LD** (`Person`/`WebSite`, `BreadcrumbList`/`CreativeWork`). _(Medium)_
- **`sitemap.xml` без `lastmod`** ([`renderSitemap()`](vite-plugins/seo.ts:164)); **`og:type` всегда `website`**, для проектов логичнее `article` ([`useDocumentMeta.ts`](src/hooks/useDocumentMeta.ts:83)). _(Low)_

## 7. Производительность

- **Google Fonts через CSS `@import`** ([`main.css`](src/assets/styles/main.css:3)) — render-blocking, нет `preconnect`. → перенести в `index.html` или самохостить. _(High)_
- **`bigImgSmall` не используется** ([`types.ts`](src/shared/types/types.ts:16), [`projects.ts`](src/shared/constants/projects.ts:54)): нет `srcset`, предзагрузка [`Project.tsx`](src/pages/Project/Project.tsx:92) всегда тянет полный `bigImg`. _(High)_
- **Шрифт `Raleway` не загружается** ([`OrbsTitle.css`](src/components/Header/OrbsTitle.css:2)) — фолбэк на системный. _(Medium)_
- **`header-bg.png` не оптимизирован** ([`Header/styles.css`](src/components/Header/styles.css:10)) — остальные изображения уже WebP. _(Medium)_
- **Тройное дублирование карточек** `COPIES = 3` ([`ProjectsSlider.tsx`](src/pages/Projects/UI/ProjectsSlider.tsx:19)); **постоянный rAF-цикл** [`SkillBackground/index.tsx`](src/components/SkillBackground/index.tsx:146) без `will-change`/троттлинга. _(Medium)_

## 8. Процессы и инфраструктура

- **Нет `.prettierignore`** — `format`/`format:check` ([`package.json`](package.json:17)) пойдут по `dist/`, `coverage/`, `test-results/`. _(High)_
- **ESLint игнорирует только `dist`/`node_modules`** ([`eslint.config.js`](eslint.config.js:12)) — не исключены артефакты. _(Medium)_
- **Пробелы `typecheck`:** [`tsconfig.app.json`](tsconfig.app.json:26) — только `src`, [`tsconfig.node.json`](tsconfig.node.json:16) — только `vite.config.ts`; вне типов остаются [`vite-plugins/seo.ts`](vite-plugins/seo.ts:1), [`playwright.config.ts`](playwright.config.ts:1), [`e2e/*.e2e.ts`](e2e/routes.e2e.ts:1), [`scripts/serve-static.mjs`](scripts/serve-static.mjs:1). _(Medium)_
- **CI без `format:check`**, нет кэша Playwright-браузеров и `concurrency` ([`.github/workflows/ci.yml`](.github/workflows/ci.yml:23)). _(Medium)_
- **`nginx.conf.example` без security-заголовков** (CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, HSTS) и без сжатия ([`nginx.conf.example`](deploy/nginx.conf.example:8)). _(Medium)_ — учесть, что inline-скрипт темы в [`index.html`](index.html:16) потребует hash/nonce в CSP.
- **Тяжёлый pre-commit:** `npm run test:all` на каждый коммит ([`.husky/pre-commit`](.husky/pre-commit:4)) — оставить lint-staged + быстрые юниты. _(Medium)_
- **Нет `engines` в** [`package.json`](package.json:1) при наличии [`.nvmrc`](.nvmrc:1). _(Low)_
- **Захардкоженный GitHub-URL** в [`Navbar.tsx`](src/components/Navbar/Navbar.tsx:21) без `rel="noopener noreferrer"`. _(Low)_

## 9. Приоритизированный план действий

**Critical**

1. Заменить `example.com` на реальный домен через env-переменную с валидацией ([`seo.ts`](src/shared/constants/seo.ts:5)).

**High** 2. Добавить `coverage.include` и не «геймить» покрытие ([`vite.config.ts`](vite.config.ts:22)). 3. `<h1>` на `/projects`; reduced-motion + пауза для автоплея слайдера. 4. `og:image` + Twitter Cards. 5. Убрать `@import` Google Fonts; задействовать `bigImgSmall` через `srcset` (или удалить поле). 6. Устранить мёртвый `AnimationText` и дублирование nbsp; унифицировать конвенцию компонентов. 7. Добавить `.prettierignore`; создать/убрать ссылку на `agents/plan.md`.

**Medium** 8. Закрыть пробелы `typecheck` (vite-plugins/e2e/playwright.config/scripts) и добавить `format:check` в CI. 9. Security-заголовки в Nginx + CSP с hash для inline-скрипта. 10. Актуализировать README и style-guide (устаревшие пути/цифры); решить вопрос русских UI-текстов и `lang`. 11. `import type` + правило `consistent-type-imports`; JSDoc на русском с `@param`/`@returns`. 12. Оптимизировать pre-commit (lint-staged + быстрые юниты). 13. a11y: `aria-live`/`role="region"` слайдера, `alt=""` для декоративных изображений, reduced-motion для CSS-анимаций, route-announcer. 14. Оптимизации производительности: `Raleway`, `header-bg.png` → WebP, виртуализация слайдера, троттлинг rAF `SkillBackground`.

**Low** 15. JSON-LD, `lastmod` в sitemap, `og:type=article`, `engines`, метаданные `manifest.json`, вынос GitHub-URL в константы, расширение barrel-теста.

Полный, детализированный разбор с путями к файлам и строками содержится в двух отчётах подэтапов (архитектура/требования и качество/тесты/a11y/SEO/производительность), синтезированных выше. Наиболее весомые направления: устранить Critical-плейсхолдер домена, закрыть пробелы в typecheck/CI, унифицировать структуру и убрать дублирование, актуализировать документацию и `agents/`, усилить безопасность и доступность.
