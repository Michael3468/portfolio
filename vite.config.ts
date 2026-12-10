/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';

import seoPlugin from './vite-plugins/seo.js';

export default defineConfig({
  plugins: [react(), seoPlugin()],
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
    // Один воркер-поток на несколько файлов: jsdom не создаётся заново для каждого файла
    pool: 'vmThreads',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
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
});
