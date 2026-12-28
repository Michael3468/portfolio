# Правила проекта Portfolio

Перед началом любой задачи:

- Прочитай все файлы в `agents/` — они автоматически загружаются как инструкции
  через `instructions: ["agents/*.md"]` в `opencode.json`. Главный из них —
  `agents/style-guide.md`; его правила обязательны для нового кода и рефакторинга.
- При конфликте между этим файлом и `agents/style-guide.md` приоритет у style-guide.

## Стек

- Vite 8 + React 19 + TypeScript (strict), React Router 7, Zustand, Framer Motion.
- Node — версия из `.nvmrc` (v24.16.0).
- Тесты: Vitest + Testing Library, e2e — Playwright.

## Структура

- `src/components/` — компоненты и их тесты (`*.test.ts(x)`), экспорт через `index.ts`.
- `src/pages/` — страницы (`Home`, `Projects`, `Project`, `Contacts`, `NotFound`).
- `src/hooks/` — хуки, `src/store/` — Zustand-сторы.
- `src/shared/` — общие `assets`, `constants`, `data`, `lib`, `types`.
- `e2e/` — Playwright-тесты (`*.e2e.ts`), конфиг — `playwright.config.ts`.

## Проверки перед завершением задачи

Запускай только те команды, которые относятся к изменённым файлам:

- Типы: `npm run typecheck`
- Линт: `npm run lint` (автофикс — `npm run lint:fix`)
- Формат: `npm run format`
- Юнит-тесты: `npm run test:run` (один файл — `npx vitest run <path>`)
- E2E: `npm run test:e2e` (сборка и Playwright без `@a11y`-тестов)
- Доступность: `npm run test:a11y` (сборка и axe-скан по WCAG A/AA)

## Доступность

- Декоративные изображения — `alt=""`; `alt` не повторяет соседний текст (`<h3>`,
  подпись кнопки, `aria-label` ссылки).
- Иконка внутри ссылки или кнопки с видимым текстом — `alt=""` и
  `aria-hidden="true"`; имя задаёт текст или `aria-label` на интерактивном элементе.
- `role="img"`/`aria-label` получает только изображение, несущее информацию,
  которой нет в тексте; декоративный CSS-фон скрывается через `aria-hidden="true"`.
- Изменение UI-разметки → `npm run test:a11y` и ручной чек-лист
  `docs/a11y-checklist.md`.

## Документация

- Перед внесением изменений читай `README.md`.
- Всегда обновляй `README.md`, если изменения затрагивают структуру проекта, команды,
  стек или тесты.
- Пиши JSDoc на русском языке к каждому React-компоненту и функции: описание, `@param`, `@returns`.
  Если сигнатура или поведение меняются — сразу обновляй JSDoc.
- `agents/style-guide.md` обновлять не нужно.

## Соглашения

- Форматирование — Prettier (`.prettierrc`), линтинг — ESLint 9 flat config.
- Комментарии, документация и JSDoc — на русском; UI-тексты, код и имена — на английском
  (интерфейс сайта англоязычный, в `index.html` указан `<html lang="en">`).
- Функциональные компоненты и хуки, без классовых компонентов и лишнего `React`-импорта.
- Не редактируй сгенерированные файлы (`dist/`, `coverage/`, `test-results/`).
- Не коммить изменения без явной просьбы.
- После выполнения каждой задачи предлагай название коммита, отражающее сделанные
  изменения (по возможности в формате Conventional Commits: `type(scope): description`) на английском, предлагай название сразу строго в виде `git commit -m 'type(scope): description'` (git commit -m '' обязателен во всех случаях).
