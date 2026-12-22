import { defineConfig, devices } from '@playwright/test';

const PORT = 4174;

/**
 * Конфигурация smoke-тестов (Playwright). Тесты проверяют собранный сайт
 * через статический сервер без SPA-fallback (`scripts/serve-static.mjs`),
 * поэтому перед запуском нужна сборка (`npm run test:e2e` делает её сам).
 *
 * Отдельный порт (4174), чтобы случайно запущенный `vite preview` на 4173
 * не подменял статический сервер и не скрывал отсутствие пререндера.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  // Ограничиваем параллельность: при запуске 8 Chromium одновременно браузеры
  // периодически падали с «Target crashed» / таймаутом запуска на машинах разработчиков.
  workers: 4,
  forbidOnly: !!process.env.CI,
  // Локально один повтор на случай редкого падения браузера («Target crashed»).
  retries: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `node scripts/serve-static.mjs dist ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
