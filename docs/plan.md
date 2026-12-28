# Анализ проекта Portfolio и рекомендации по улучшению

Анализ выполнен в два подэтапа (архитектура/требования и качество/тесты/a11y/SEO/производительность), только read-only, без изменений кода. Ниже — сводный отчёт с приоритизированными рекомендациями.

## 8. Процессы и инфраструктура

- **CI без `format:check`**, нет кэша Playwright-браузеров и `concurrency` ([`.github/workflows/ci.yml`](.github/workflows/ci.yml:23)). _(Medium)_
- **`nginx.conf.example` без security-заголовков** (CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, HSTS) и без сжатия ([`nginx.conf.example`](deploy/nginx.conf.example:8)). _(Medium)_ — учесть, что inline-скрипт темы в [`index.html`](index.html:16) потребует hash/nonce в CSP.
- **Тяжёлый pre-commit:** `npm run test:all` на каждый коммит ([`.husky/pre-commit`](.husky/pre-commit:4)) — оставить lint-staged + быстрые юниты. _(Medium)_
- **Нет `engines` в** [`package.json`](package.json:1) при наличии [`.nvmrc`](.nvmrc:1). _(Low)_
- **Захардкоженный GitHub-URL** в [`Navbar.tsx`](src/components/Navbar/Navbar.tsx:21) без `rel="noopener noreferrer"`. _(Low)_

## 9. Приоритизированный план действий

**Low** 14. ~~JSON-LD~~ (сделано), ~~`lastmod` в sitemap~~ (сделано), ~~`og:type=article`~~ (сделано), `engines`, метаданные `manifest.json`, вынос GitHub-URL в константы, расширение barrel-теста.

Полный, детализированный разбор с путями к файлам и строками содержится в двух отчётах подэтапов (архитектура/требования и качество/тесты/a11y/SEO/производительность), синтезированных выше. Наиболее весомые направления: закрыть пробелы в typecheck/CI, унифицировать структуру и убрать дублирование, актуализировать документацию и `agents/`, усилить безопасность и доступность.
