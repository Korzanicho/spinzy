import eslintJs from '@eslint/js';
import prettierConfig from 'eslint-config-prettier';
import i18nextPlugin from 'eslint-plugin-i18next';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import globals from 'globals';
import typescriptEslint from 'typescript-eslint';

const APP_SOURCE_FILES = ['apps/mobile/app/**/*.{ts,tsx}', 'apps/mobile/src/**/*.{ts,tsx}'];
const UI_COMPONENT_FILES = ['apps/mobile/app/**/*.tsx', 'apps/mobile/src/**/*.tsx'];
const TEMPLATE_ENGINE_SOURCE_FILES = ['packages/template-engine/src/**/*.ts'];
const OFFLINE_SOURCE_FILES = [
  ...APP_SOURCE_FILES,
  'packages/content-model/src/**/*.ts',
  ...TEMPLATE_ENGINE_SOURCE_FILES,
];

const NETWORK_API_MESSAGE =
  'Spinzy works fully offline (constitution IV, FR-029) — network APIs are not allowed.';

// Strings shown to the user: JSX text, these attributes, these screen options, these callees.
// Every other string-valued JSX attribute must be listed as non-UI, so a new prop is reviewed once.
const userFacingTextRuleOptions = {
  mode: 'all',
  'jsx-attributes': {
    include: ['accessibilityLabel', 'accessibilityHint', 'title', 'placeholder', 'label'],
    exclude: [
      'testID',
      'nativeID',
      'accessibilityRole',
      'accessibilityLanguage',
      'accessibilityLiveRegion',
      'importantForAccessibility',
      'role',
      'name',
      'href',
      'style',
      'contentContainerStyle',
      'edges',
      'key',
      'color',
      'accent',
      'backgroundColor',
    ],
  },
  'object-properties': {
    include: ['title', 'headerBackTitle'],
  },
  callees: {
    exclude: [
      'i18n(ext)?',
      't',
      'require',
      'import',
      'push',
      'replace',
      'navigate',
      'changeLanguage',
      'getString',
      'set',
      'remove',
      'startsWith',
      'endsWith',
      'includes',
      'split',
      'join',
      'Error',
      'useFonts',
      'addEventListener',
      'console\\..+',
    ],
  },
  words: {
    exclude: ['[0-9!-/:-@[-`{-~]+', '[A-Z_-]+', '[a-z]+(-[a-z0-9]+)+'],
  },
};

export default typescriptEslint.config(
  {
    ignores: [
      '**/node_modules/**',
      'apps/mobile/ios/**',
      'apps/mobile/android/**',
      'apps/mobile/dist/**',
      'apps/mobile/build/**',
      'apps/mobile/.expo/**',
      'apps/mobile/expo-env.d.ts',
      'apps/mobile/__tests__/quality-gates/fixtures/**',
      'design/**',
      '.specify/**',
      '.github/skills/**',
    ],
  },
  eslintJs.configs.recommended,
  ...typescriptEslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { react: reactPlugin, 'react-hooks': reactHooksPlugin },
    settings: { react: { version: 'detect' } },
    languageOptions: { globals: { ...globals.node } },
    rules: {
      ...reactPlugin.configs.recommended.rules,
      ...reactPlugin.configs['jsx-runtime'].rules,
      ...reactHooksPlugin.configs.recommended.rules,
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { globals: { ...globals.node } },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: OFFLINE_SOURCE_FILES,
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: NETWORK_API_MESSAGE },
        { name: 'XMLHttpRequest', message: NETWORK_API_MESSAGE },
        { name: 'WebSocket', message: NETWORK_API_MESSAGE },
      ],
      'no-restricted-properties': [
        'error',
        ...['globalThis', 'window', 'global'].flatMap((globalObject) =>
          ['fetch', 'XMLHttpRequest', 'WebSocket'].map((networkApi) => ({
            object: globalObject,
            property: networkApi,
            message: NETWORK_API_MESSAGE,
          })),
        ),
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            'axios',
            'expo-network',
            'expo-updates',
            '@react-native-community/netinfo',
            ...['http', 'https', 'http2', 'net', 'tls', 'dgram'].flatMap((nodeModule) => [
              nodeModule,
              `node:${nodeModule}`,
            ]),
          ].map((networkModule) => ({ name: networkModule, message: NETWORK_API_MESSAGE })),
        },
      ],
    },
  },
  {
    files: TEMPLATE_ENGINE_SOURCE_FILES,
    rules: { 'no-console': 'error' },
  },
  {
    files: UI_COMPONENT_FILES,
    plugins: { i18next: i18nextPlugin },
    rules: {
      'i18next/no-literal-string': ['error', userFacingTextRuleOptions],
    },
  },
  prettierConfig,
);
