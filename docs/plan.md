# Анализ безопасности проекта Portfolio и план улучшений

Дата анализа: 28.12.2026. |

## 4. Принятые риски и ограничения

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
- [x] Прогнать `npm run format:check`, `npm run lint`, `npm run typecheck`,
      `npm run test:coverage`, `npm run test:e2e`, `npm run test:a11y`.
