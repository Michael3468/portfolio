/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';

import { resolveSiteUrl } from './src/shared/constants/siteUrl.js';
import seoPlugin from './vite-plugins/seo.js';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const siteUrl = resolveSiteUrl(env.VITE_SITE_URL);

  return {
    plugins: [react(), seoPlugin(siteUrl)],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/setupTests.ts'],
      css: false,
      // Пул forks запускает каждый тестовый файл в отдельном процессе. Два воркера
      // одновременно — компромисс скорости и стабильности: при большем числе
      // параллельно стартующих Node-процессов они периодически падали с SIGSEGV.
      pool: 'forks',
      maxWorkers: 2,
      coverage: {
        provider: 'v8',
        reporter: ['text', 'html'],
        // Считаем покрытие по всем исходникам, а не только по файлам, которые
        // импортированы тестами. Без include непротестированный файл не попадает
        // в знаменатель, и порог 100% можно обойти, просто не написав тест.
        include: ['src/**/*.{ts,tsx}', 'vite-plugins/**/*.ts'],
        // setupTests.ts — инфраструктура тестов, а не код приложения.
        exclude: ['src/setupTests.ts'],
        // Фактическое покрытие — 100% по всем метрикам (полный прогон юнит-тестов).
        // Порог зафиксирован на достигнутом уровне: новая непокрытая логика
        // уронит `npm run test:coverage` (этот шаг есть в CI), а не тихо снизит качество.
        thresholds: {
          statements: 100,
          branches: 100,
          functions: 100,
          lines: 100,
        },
      },
    },
  };
});
