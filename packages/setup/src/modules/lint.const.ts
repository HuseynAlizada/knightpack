import { FLAT_CONFIG_FILES } from '../core/eslintConfig.js';

export const SHERIFF_ESLINT_FILE = 'eslint.config.commit-sheriff.mjs';
export const OVERWRITTEN_FILES = [
  'eslint.config.mjs',
  SHERIFF_ESLINT_FILE,
  '.prettierrc.js',
  '.prettierrc.cjs',
];
export const OTHER_PRETTIER_FILES = [
  '.prettierrc',
  '.prettierrc.json',
  '.prettierrc.yaml',
  '.prettierrc.yml',
  '.prettierrc.json5',
  '.prettierrc.mjs',
  '.prettierrc.ts',
  '.prettierrc.mts',
  '.prettierrc.cts',
  '.prettierrc.toml',
  'prettier.config.js',
  'prettier.config.mjs',
  'prettier.config.cjs',
  'prettier.config.ts',
  'prettier.config.mts',
  'prettier.config.cts',
];
export const LINT_CONFIG_FILES = [
  ...FLAT_CONFIG_FILES,
  '.eslintrc',
  '.eslintrc.js',
  '.eslintrc.cjs',
  '.eslintrc.json',
  '.eslintrc.yaml',
  '.eslintrc.yml',
  '.prettierrc.js',
  '.prettierrc.cjs',
  ...OTHER_PRETTIER_FILES,
];

export const SHADOWING_ESLINT_FILE = 'eslint.config.js';
export const OWNED_FLAT_CONFIGS = [SHADOWING_ESLINT_FILE, 'eslint.config.mjs'];
export const SHERIFF_PRETTIER_FILE = '.prettierrc.js';
export const PRETTIER_FILE = '.prettierrc.cjs';

export const ESLINT_ENTRY_FILE = 'eslint.config.mjs';
export const PROJECT_SERVICE_MARKER = 'projectService: true';
export const PROJECT_SERVICE_ENTRY = `{
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: {
      parserOptions: { project: null, ${PROJECT_SERVICE_MARKER}, tsconfigRootDir: import.meta.dirname },
    },
  }`;
export const BACKUP_IGNORE = '.knightkit-backup/**';
export const GENERATED_CONFIGS_IGNORE = 'eslint.config.*.mjs';
export const GENERATED_IGNORES = `ignores: ['${GENERATED_CONFIGS_IGNORE}', '${BACKUP_IGNORE}']`;
export const GENERATED_CONFIGS_ENTRY = `{ ${GENERATED_IGNORES} }`;

export const SUPPORTED_ESLINT = '^9';
export const SUPPORTED_TYPESCRIPT = '~6.0';
export const ESLINT_CORE_PACKAGES = ['eslint', '@eslint/js'];
