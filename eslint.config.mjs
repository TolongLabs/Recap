import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const typescript = [
  'frontend/**/*.{ts,tsx}',
  'packages/**/*.ts',
  'server/**/*.ts',
  'scripts/*.ts',
  'tests/*.ts',
  'vitest.config.mts'
]

export default [
  { ignores: ['**/node_modules/**', '**/dist/**', '**/.wrangler/**', '**/*.d.ts', 'docs/**', '.*/**'] },
  { files: ['**/*.{js,mjs}'], ...js.configs.recommended, languageOptions: { globals: globals.node } },
  ...tseslint.configs.recommended.map((config) => ({ ...config, files: typescript })),
  { files: typescript, rules: { 'no-debugger': 'error', '@typescript-eslint/no-explicit-any': 'error' } },
  { files: ['frontend/**/*.{ts,tsx}'], ...reactHooks.configs.flat.recommended },
  prettier
]
