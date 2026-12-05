import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

/**
 * Paketgrenzen: Ein Arbeitspaket darf NICHT direkt aus dem Ordner eines anderen
 * Arbeitspakets importieren – nur über src/contracts/ und src/app/ (Integrationsschicht).
 */
const AP_FOLDERS = {
  'src/mqtt/**': ['**/store/**', '**/ui/**'], // AP1
  'src/store/**': ['**/mqtt/**', '**/ui/**'], // AP2
  'src/ui/control/**': ['**/mqtt/**', '**/store/**', '**/ui/messages/**', '**/messages/**', '**/dashboard/**'], // AP3
  'src/ui/messages/**': ['**/mqtt/**', '**/store/**', '**/ui/control/**', '**/control/**', '**/dashboard/**'], // AP4
  'src/ui/dashboard/**': ['**/mqtt/**', '**/store/**', '**/control/**', '**/messages/**'], // AP5
}

const boundaryRules = Object.entries(AP_FOLDERS).map(([files, forbidden]) => ({
  files: [files],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: forbidden,
            message:
              'Paketgrenze verletzt: Andere Arbeitspakete nur über src/contracts/ bzw. die Hooks in src/app/ nutzen (siehe README).',
          },
        ],
      },
    ],
  },
}))

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    rules: {
      // Im Grundgerüst sind Parameter oft noch ungenutzt (TODO-Stubs).
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },
  ...boundaryRules,
])
