# Анализ безопасности проекта Portfolio и план улучшений

Дата анализа: 28.12.2026. |

## 3. План улучшений

### P0 — сделать в первую очередь

#### 3.1. Обновить зависимости с известными уязвимостями

По результатам `npm audit` от 28.12.2026:

- **`vite` 8.3.5 (critical)** — RCE в сетевом dev-сервере
  ([GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7),
  исправлено в `8.3.7+`). В `package.json` диапазон `^8.3.0`, но lock-файл закрепляет
  уязвимую версию.
- **`react-router` 7.18.3 / `react-router-dom` 7.18.3 (high/moderate)** —
  prototype pollution через vendored `turbo-stream`, DoS при SSR-рендере
  route-manifest и XSS в `escapeHtml` для meta refresh
  ([GHSA-2rq8-3rm6-2w8f](https://github.com/advisories/GHSA-2rq8-3rm6-2w8f),
  [GHSA-qhgm-jj2j-75wj](https://github.com/advisories/GHSA-qhgm-jj2j-75wj),
  [GHSA-mjj8-rxh9-q8f5](https://github.com/advisories/GHSA-mjj8-rxh9-q8f5),
  исправлено в `7.18.5+`). В текущем SPA-режиме проблемные серверные API не
  используются, но production-зависимость всё равно нужно обновить.
- **`vitest` 5.0.1 / `@vitest/coverage-v8` 5.0.1 (moderate)** — code injection при
  регистрации ручных моков и Windows path traversal
  ([GHSA-qxg6-89mg-rqv8](https://github.com/advisories/GHSA-qxg6-89mg-rqv8),
  [GHSA-xp26-3454-mjgp](https://github.com/advisories/GHSA-xp26-3454-mjgp),
  исправлено в `5.0.3+`).
- Транзитивные: `cross-spawn` (critical, command injection на Windows),
  `parse5` (high, DoS), `minimatch`, `semver`, `@typescript-eslint/*`,
  `eslint-plugin-sonarjs` (moderate).

Действия:

1. Выполнить `npm audit fix` (без `--force`, чтобы не получить мажорные обновления
   несовместимых пакетов), проверить дифф `package.json`/`package-lock.json`.
2. Если транзитивные пакеты не обновляются автоматически — добавить точечные
   `overrides` в `package.json` или обновить родительские пакеты
   (`eslint-plugin-sonarjs`, `typescript-eslint` и т. п.).
3. Пересобрать lock-файл и прогнать полный набор проверок:
   `npm run typecheck`, `npm run lint`, `npm run test:coverage`,
   `npm run test:e2e`, `npm run test:a11y`.
4. Не запускать dev-сервер Vite с `--host 0.0.0.0` и не публиковать его наружу;
   для локальной разработки достаточно значения по умолчанию `localhost`.

Критерий готовности: `npm audit` не показывает critical/high в production- и
dev-зависимостях (или оставшиеся moderate задокументированы с обоснованием),
все проверки зелёные.

#### 3.2. Исправить `scripts/serve-static.mjs`

Файл используется для локального preview и e2e, но содержит две проблемы:

1. **Падение на некорректном URL.** `decodeURIComponent(new URL(...).pathname)`
   выполняется без обработки ошибок: запрос с битым percent-кодированием
   (например, `/%E0%A4%A`) выбросит `URIError` и уронит процесс сервера.
   Обернуть разбор URL и `decodeURIComponent` в `try/catch`, возвращать
   `400 Bad Request` с `Content-Type: text/plain; charset=utf-8`, добавить тест в
   `scripts/serve-static.test.mjs` (сервер должен оставаться рабочим после такого
   запроса).
2. **Прослушивание всех интерфейсов.** `server.listen(port, callback)` без хоста
   открывает порт на `0.0.0.0`/`::`. Привязать сервер к loopback
   (`127.0.0.1`), обновить `playwright.config.ts` (`baseURL` на
   `http://127.0.0.1:${PORT}`) и при необходимости разрешить переопределение
   хоста через аргумент/переменную окружения только явно.

Дополнительно (P2): если сервер используется не только для e2e, добавить в ответы
`X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
`X-Content-Type-Options: nosniff` и CSP; для `resolveFile` можно проверять
`fs.realpathSync`, чтобы symlink внутри `dist/` не вывел за пределы корня.

### P1 — важные улучшения

#### 3.3. Валидировать `projects.json` на сборке и на клиенте

Сейчас `src/shared/constants/projects.ts` делает `rawProjects as RawProject[]`, а
`vite-plugins/seo.ts` проверяет только `id`, `title`, `skills` и формат `updatedAt`.
Из-за этого при изменении JSON (или попадании туда недоверенных данных) возможны:

- **XSS/небезопасные переходы**: `gitHubLink` и `liveDemo` без проверки схемы
  попадают в `<a href>` (`ButtonIconWithLink`). Значение вида
  `javascript:alert(1)` должно отклоняться на сборке.
- **CSS-инъекция / нежелательные сетевые запросы**: `background` попадает в
  inline-стили (`Project.tsx`, карточка `Projects/UI/Project.tsx`). Нужно
  принимать только строгий формат цвета (`#rgb`, `#rrggbb`, `rgb(r, g, b)`).
- **Некорректные данные**: отрицательный/дробный `id`, дубли `id`, неизвестный
  `section`, неверные пути изображений.

Рекомендация:

1. Вынести общую функцию валидации (например,
   `src/shared/lib/validateProjects.ts`) без зависимостей от Vite/DOM, чтобы её
   могли использовать и `src/shared/constants/projects.ts`, и `vite-plugins/seo.ts`.
2. Проверять:
   - `id` — положительное целое число, уникальное в массиве;
   - `section` — только `'project' | 'testTask'`;
   - `title` и `skills` — непустые строки разумной длины;
   - `img`/`bigImg`/`bigImgSmall` — шаблон
     `^(projects|testProjects)/[A-Za-z0-9_-]+\.webp$` и наличие файла
     (клиентская `resolveImage` уже проверяет наличие);
   - `background` — строгий цветовой формат, без `url(...)`, `expression`, `;`;
   - `gitHubLink`/`liveDemo` — абсолютный URL только с протоколом `https:`
     (без `javascript:`, `data:`, логина/пароля в URL);
   - `updatedAt` — `YYYY-MM-DD` и корректная дата.
3. При ошибке валидации ронять сборку с понятным сообщением (файл, индекс,
   поле). В рантайме для `ButtonIconWithLink` дополнительно добавить защитную
   проверку `isSafeHttpUrl(link)` (defense in depth): при невалидной ссылке не
   выводить `href`/`target`, а лучше не рендерить ссылку.
4. Покрыть валидатор и компоненты тестами: `javascript:`-ссылка отклоняется,
   `background` с `url(...)` отклоняется, XSS-строки в `title`/`skills`
   остаются экранированным текстом в HTML и JSON-LD.

Критерий готовности: некорректный `projects.json` не может попасть в сборку;
XSS-полезная нагрузка в данных не создаёт исполняемый HTML/опасный `href`.

#### 3.4. Ужесточить `src/shared/constants/siteUrl.ts`

`normalizeSiteUrl` проверяет, что `new URL(...)` парсится и протокол `http(s)`,
но возвращает исходную строку `normalized`, а не нормализованный URL. Строка с
управляющими символами/переводами строк (если `VITE_SITE_URL` задан неаккуратно
или скомпрометирован в CI) может попасть в `robots.txt`, `sitemap.xml` и
HTML-атрибуты.

Рекомендация: после `new URL` возвращать канонический адрес
(`parsed.origin + parsed.pathname` без завершающего `/`), запретить
`username`/`password`, `search`/`hash` (или явно документировать их
недопустимость) и любые управляющие символы/пробелы; добавить тесты.

#### 3.5. Security-заголовки для всех целевых хостингов

CSP и заголовки сейчас есть только в `deploy/nginx.conf.example`. При деплое на
Vercel (продовый домен), Netlify/Cloudflare Pages (`dist/_redirects` уже
генерируется) и GitHub Pages заголовки не применяются.

Рекомендация:

- **Nginx** — оставить текущий конфиг как основной эталон; дополнительно добавить
  `server_tokens off;` и редирект HTTP → HTTPS (если Nginx терминирует TLS).
- **Netlify / Cloudflare Pages** — генерировать `dist/_headers` в
  `vite-plugins/seo.ts` рядом с `_redirects` (или хранить в `public/`), с теми же
  заголовками, что в Nginx: CSP с актуальным SHA-256 хешем inline-скрипта темы,
  `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
  `Strict-Transport-Security`, `Permissions-Policy`.
- **Vercel** — добавить `vercel.json` с блоком `headers` (аналогичные значения)
  либо настроить заголовки в панели проекта; проверять в CI/вручную через
  `curl -I`.
- **GitHub Pages** — кастомные response-заголовки недоступны; зафиксировать это
  ограничение в README и либо использовать CDN/прокси (Cloudflare) перед Pages,
  либо перенести прод на хостинг с поддержкой заголовков.

Дополнительно к CSP (P2): добавить `Permissions-Policy: camera=(), microphone=(),
geolocation=(), payment=(), usb=()`, `Cross-Origin-Opener-Policy: same-origin`,
`Cross-Origin-Resource-Policy: same-origin`; проверить необходимость
`style-src 'unsafe-inline'` (см. раздел 4) и при возможности перейти на
`style-src 'self'; style-src-attr 'unsafe-inline'`.

#### 3.6. Усилить CI и контроль зависимостей

В `.github/workflows/ci.yml`:

1. Добавить `permissions: contents: read` на уровень workflow/job — минимальные
   права токена `GITHUB_TOKEN`.
2. Добавить шаг проверки зависимостей после `npm ci`, например
   `npm audit --audit-level=high` (или `--omit=dev` для production-гейта и
   отдельный шаг для dev). После обновления зависимостей шаг должен быть зелёным.
3. Подключить Dependabot (`.github/dependabot.yml`) для `npm` и
   `github-actions` с еженедельным расписанием; по возможности закрепить версии
   GitHub Actions на commit SHA.
4. В CI можно использовать `npm ci --ignore-scripts` (husky в CI не нужен),
   если не требуется запуск lifecycle-скриптов зависимостей.

### P2 — дополнительная защита и гигиена

#### 3.7. CSP и сторонние ресурсы

- Сейчас в CSP разрешены `style-src 'self' 'unsafe-inline'` и Google Fonts
  (`fonts.googleapis.com`, `fonts.gstatic.com`). `'unsafe-inline'` нужен для
  inline-стилей React/framer-motion; это осознанный компромисс, но он снижает
  защиту от CSS-инъекций — поэтому валидация `background` из `projects.json`
  обязательна.
- Рассмотреть **self-hosting шрифтов** (WOFF2 в `public/`/`src/assets/`): это
  убирает зависимость от внешнего CDN, уменьшает утечку IP/Referer в Google,
  позволяет убрать `fonts.googleapis.com`/`fonts.gstatic.com` из CSP и
  `preconnect` из `index.html`. SRI для Google Fonts CSS затруднён, так как
  отдаваемый CSS зависит от User-Agent.
- В CSP можно явно добавить `manifest-src 'self'`, `media-src 'none'`,
  `worker-src 'none'`, `frame-src 'none'`, `form-action 'self'`,
  `base-uri 'self'`; для продакшена без API `connect-src 'none'` (если
  когда-нибудь появится API — вернуть `'self'`).
- `require-trusted-types-for 'script'` — опционально, только после проверки
  совместимости с React 19 и framer-motion.

#### 3.8. ESLint-правила против XSS и небезопасного DOM API

Добавить в `eslint.config.js`:

- `react/no-danger: 'error'`;
- `no-eval: 'error'`, `no-new-func: 'error'`, `no-script-url: 'error'`;
- `no-restricted-syntax` (или `@typescript-eslint/no-implied-eval`) для
  `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`;
- в тестах заменить очистку через `innerHTML = ''` на `replaceChildren()`, чтобы
  правило действовало без исключений.

#### 3.9. Уточнения по XSS и приватности

- В `useDocumentMeta.ts` селектор `meta[${attr}="${key}"]` безопасен, пока `key`
  — внутренняя константа. Если появится динамический ключ, использовать
  `CSS.escape(key)` или поиск по атрибутам без подстановки в селектор.
- В `renderHead` (сборка) `escapeAttr` экранирует `& " < >`; для полноты можно
  добавить экранирование `'` (`&#39;`), хотя атрибуты сейчас всегда в двойных
  кавычках. В `renderRobots`/`renderSitemap` значения приходят из проверенного
  `SITE_URL` — после усиления `siteUrl.ts` это станет гарантированным.
- `noindex, nofollow` на `/contacts` и `rel="nofollow"` — только сигналы для
  поисковиков, а не защита данных: email и Telegram остаются в HTML/JS-бандле.
  Если нужна защита от скрейпинга, рассматривать контактную форму/прокси на
  сервере, а не сокрытие в клиенте.
- Никогда не хранить секреты в переменных `VITE_*` — они встраиваются в
  клиентский бандл. Секреты допустимы только в серверных/CI-переменных.

#### 3.10. Дополнительные тесты безопасности

- Юнит-тесты на валидатор `projects.json` и `isSafeHttpUrl`;
- тест `renderHead` с `title`/`description`/JSON-LD, содержащими
  `</script><script>alert(1)</script>`, `"><img src=x onerror=alert(1)>`;
- тест `serve-static`: битый `%`-encoded URL → 400 и сервер не падает;
- тест конфигурации `_headers`/`vercel.json` по аналогии с
  `scripts/nginx-conf.test.mjs` (проверка наличия CSP и актуального хеша
  inline-скрипта темы);
- e2e-проверка, что все внешние ссылки на страницах проектов имеют только
  `https:` и `rel="noopener noreferrer"`.

## 4. Принятые риски и ограничения

- **`style-src 'unsafe-inline'`** остаётся, пока React/framer-motion используют
  inline-стили; компенсируется строгой валидацией данных и отсутствием
  пользовательского контента.
- **Внешние Google Fonts** — приемлемо, но лучше self-hosting (см. 3.7).
- **Статический хостинг без заголовков (GitHub Pages)** — ограничение платформы;
  требуется либо прокси/CDN, либо смена хостинга для полноценного CSP.
- **Нет аутентификации, форм и API** — CSRF, IDOR, broken access control и
  SQL-инъекции сейчас не применимы; при появлении backend добавить
  параметризованные запросы/ORM, серверную валидацию, CSRF-защиту, rate limiting
  и проверку прав доступа.

## 5. Чек-лист внедрения

- [ ] `npm audit` — обновить уязвимые зависимости, зафиксировать результат в PR.
- [ ] `scripts/serve-static.mjs`: обработка `URIError` (400) + bind на loopback.
- [ ] Общий валидатор `projects.json` для клиента и build-плагина.
- [ ] Проверка схем URL (`https:`/`http:` whitelist) и `rel="noopener noreferrer"`.
- [ ] Проверка формата `background` (только безопасный цвет).
- [ ] Усилить `normalizeSiteUrl` (канонический URL, запрет управляющих символов).
- [ ] Security-заголовки для Vercel/Netlify/Cloudflare Pages; задокументировать
      ограничение GitHub Pages.
- [ ] CI: `permissions: contents: read`, `npm audit`, Dependabot.
- [ ] ESLint-правила против `dangerouslySetInnerHTML`/`innerHTML`/`eval`.
- [ ] Тесты безопасности (XSS-строки, невалидные URL/CSS, битый URL в статическом
      сервере).
- [ ] Прогнать `npm run format:check`, `npm run lint`, `npm run typecheck`,
      `npm run test:coverage`, `npm run test:e2e`, `npm run test:a11y`.
