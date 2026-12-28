# Анализ безопасности проекта Portfolio и план улучшений

Дата анализа: 28.12.2026. |

## 3. План улучшений

### P2 — дополнительная защита и гигиена

#### 3.7. Дополнительные тесты безопасности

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
- **Статический хостинг без заголовков (GitHub Pages)** — ограничение платформы;
  требуется либо прокси/CDN, либо смена хостинга для полноценного CSP.
- **Нет аутентификации, форм и API** — CSRF, IDOR, broken access control и
  SQL-инъекции сейчас не применимы; при появлении backend добавить
  параметризованные запросы/ORM, серверную валидацию, CSRF-защиту, rate limiting
  и проверку прав доступа.

## 5. Чек-лист внедрения

- [x] Security-заголовки для Vercel/Netlify/Cloudflare Pages; задокументировать
      ограничение GitHub Pages.
- [x] CI: `permissions: contents: read`, `npm audit`, Dependabot.
- [x] ESLint-правила против `dangerouslySetInnerHTML`/`innerHTML`/`eval`.
- [ ] Прогнать `npm run format:check`, `npm run lint`, `npm run typecheck`,
      `npm run test:coverage`, `npm run test:e2e`, `npm run test:a11y`.
