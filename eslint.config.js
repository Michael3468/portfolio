import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import importHelpers from 'eslint-plugin-import-helpers';
import importPlugin from 'eslint-plugin-import';
import sonarjs from 'eslint-plugin-sonarjs';

export default tseslint.config(
  {
    // Зависимости и артефакты сборки/тестов/инструментов не линтим
    // (список синхронизирован с .prettierignore и .gitignore).
    ignores: [
      'node_modules',
      'dist',
      'coverage',
      'test-results',
      'playwright-report',
      'blob-report',
      'playwright/.cache',
      'browser-screenshots',
      '**/*.tsbuildinfo',
      '.husky/_',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: { ...globals.node },
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      react,
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'import-helpers': importHelpers,
      import: importPlugin,
    },
    settings: {
      react: { version: 'detect' },
    },
    rules: {
      ...react.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'react/react-in-jsx-scope': 'off',
      'react/jsx-uses-react': 'off',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          prefer: 'type-imports',
          fixStyle: 'inline-type-imports',
          // `typeof import('react')` нужен в vi.mock — это не обычный импорт типа
          disallowTypeAnnotations: false,
        },
      ],
      'import-helpers/order-imports': [
        'warn',
        {
          newlinesBetween: 'always',
          groups: ['module', '/^@\\//', ['parent', 'sibling', 'index']],
          alphabetize: { order: 'asc', ignoreCase: true },
        },
      ],
      // Защита от XSS и небезопасных DOM/JS API:
      // - react/no-danger запрещает dangerouslySetInnerHTML в JSX;
      // - no-eval/no-new-func/no-script-url блокируют динамическое исполнение кода;
      // - no-restricted-syntax закрывает прямой доступ к небезопасным DOM API
      //   (dangerouslySetInnerHTML сюда не попадает — это JSX-атрибут, его ловит react/no-danger).
      'react/no-danger': 'error',
      'no-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[property.name='innerHTML']",
          message: 'innerHTML небезопасен (XSS). Используйте textContent или DOM API.',
        },
        {
          selector: "MemberExpression[property.name='outerHTML']",
          message: 'outerHTML небезопасен (XSS). Используйте DOM API.',
        },
        {
          selector: "CallExpression[callee.property.name='insertAdjacentHTML']",
          message: 'insertAdjacentHTML небезопасен (XSS). Создавайте узлы через createElement.',
        },
        {
          selector: "CallExpression[callee.object.name='document'][callee.property.name='write']",
          message: 'document.write небезопасен и несовместим с SPA. Обновляйте DOM через API.',
        },
      ],
    },
  },
  {
    // Тесты намеренно используют javascript:-URL, чтобы проверить их отклонение
    // (isSafeHttpUrl, validateProjects, ButtonIconWithLink, seo-плагин), поэтому
    // no-script-url в тестовых файлах отключён — иначе эти проверки не выразить.
    files: ['**/*.test.{ts,tsx}'],
    rules: {
      'no-script-url': 'off',
    },
  },
  // Официальный recommended-набор SonarSource (eslint-plugin-sonarjs v4):
  // 1:1 правила SonarQube для JavaScript/TypeScript (sonar-*).
  {
    ...sonarjs.configs.recommended,
    name: 'sonarjs/recommended',
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      // Сохраняем все recommended-правила sonarjs и уточняем порог
      // когнитивной сложности = 15 (дефолт SonarQube Quality Gate)
      ...sonarjs.configs.recommended.rules,
      'sonarjs/cognitive-complexity': ['error', 15],
      'sonarjs/todo-tag': 'off',
    },
  },
);
