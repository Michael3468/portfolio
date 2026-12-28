# Анализ проекта Portfolio и рекомендации по улучшению

## 10. Что ещё осталось сделать

### Medium

- **Метаданные `public/manifest.json`.** Файл не менялся с коммита `ad1c42e`; добавить недостающие поля `description`, `lang`, `scope`, `id` (при необходимости — `orientation`).
- **Оптимизировать pre-commit.** `.husky/pre-commit` по-прежнему запускает `lint-staged`, `npm run test:run`, `npm run test:a11y` и `npm run test:e2e` (две сборки подряд). Оставить в pre-commit только `lint-staged` и быстрые юнит-тесты, а e2e/a11y перенести в pre-push/CI. Синхронизировать с этим описанием `README.md` и комментарий в `.husky/pre-push`.
- **Дополнить JSDoc по правилам `AGENTS.md` и `agents/style-guide.md`** (на русском, с `@param`/`@returns`):
  - добавить JSDoc компонентам `Footer`, `Header`, `Navbar`, `ButtonToggleDarkMode`, `OrbsTitle`;
  - дополнить/исправить `dropOrbs`, `reloadPage`, `upsertMeta`, `useDocumentMeta`;
  - исправить `getInitialDarkMode` в `src/store/darkModeStore.ts`: сейчас JSDoc фактически относится к константе `DEFAULT_DARK_MODE`;
  - проверить локальные обработчики и колбэки (`loadFeatures`, обработчики в `SkillBackground`, `AnimationTyping`, `ProjectsSlider` и др.).
- **Актуализировать документацию и `agents/`:**
  - решить противоречие по языку UI: `AGENTS.md` и `agents/style-guide.md` требуют русские UI-тексты, но фактический интерфейс английский и в `index.html` стоит `<html lang="en">`; либо обновить правила под английский UI, либо перевести UI и `lang` на русский;
  - обновить `agents/style-guide.md` §7: заменить несуществующие `projectsList.ts`, `testTasksList.ts`, `theme.ts` на актуальные `projects.ts`, `seo.ts`, `siteUrl.ts`, `social.ts` и согласовать состав экспорта `src/shared/constants/index.ts`;
  - обновить чек-лист в `agents/style-guide.md` §1/§11: указать `npm run typecheck` (вместо `tsc -p tsconfig.app.json`), добавить `test:coverage`, `test:e2e`, `test:a11y`, `format:check`;
  - исправить `docs/a11y-checklist.md`: `npm run test:e2e` не включает axe-тест (`--grep-invert @a11y`), полный прогон — `npm run test:all` или `test:e2e` + `test:a11y`.
- **Унифицировать структуру и убрать оставшееся дублирование:**
  - привести `src/pages/Projects/UI/` к общей схеме: добавить баррель/barrel-тест или реэкспортировать `ProjectsSlider` через `src/pages/Projects/index.ts` (сейчас там только `Project` и `Projects`);
  - согласовать реэкспорт констант: `src/shared/constants/index.ts` сейчас не экспортирует `seo.ts` и `siteUrl.ts`, хотя style-guide требует реэкспорт всех общих констант через баррель;
  - заменить разовое чтение `window.matchMedia` на `usePrefersReducedMotion` в `Project`, `SkillBackground`, `OrbsTitle`, `AnimatedTitle`, если нужна реакция на смену системной настройки без перезагрузки;
  - вынести дублирующиеся `ProjectData` и `getProjectBySection` из `e2e/routes.e2e.ts` и `e2e/a11y.e2e.ts` в общий модуль.

### Low

- **Закрыть мелкий пробел typecheck:** включить `scripts/nginx-conf.test.mjs` в `include` файла `tsconfig.node.json` (сейчас там только `scripts/serve-static.mjs`).
- **Поддерживать `docs/plan.md` в актуальном состоянии:** отмечать закрытые пункты и не удалять незакрытые замечания при обновлении отчёта.

Полный, детализированный разбор с путями к файлам и строками содержится в двух отчётах подэтапов (архитектура/требования и качество/тесты/a11y/SEO/производительность), синтезированных выше. Наиболее весомые направления: закрыть пробелы в typecheck/CI, унифицировать структуру и убрать дублирование, актуализировать документацию и `agents/`, усилить безопасность и доступность.
