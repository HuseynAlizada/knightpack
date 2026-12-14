import path from 'node:path';

import { isCancel, select } from '@clack/prompts';

import { getExistingFiles, isFile } from '../core/fsUtils.js';
import { getPackageVersion } from '../core/templates.js';
import { defineModule, emptyPlan } from '../core/defineModule.js';

import type { IModuleIo, IProjectContext } from '../core/types.js';

const SHERIFF_ESLINT_FILE = 'eslint.config.commit-sheriff.mjs';
const OVERWRITTEN_FILES = ['eslint.config.mjs', SHERIFF_ESLINT_FILE, '.prettierrc.js'];
const LINT_CONFIG_FILES = [
  'eslint.config.js',
  'eslint.config.mjs',
  'eslint.config.cjs',
  'eslint.config.ts',
  '.eslintrc',
  '.eslintrc.js',
  '.eslintrc.cjs',
  '.eslintrc.json',
  '.prettierrc',
  '.prettierrc.js',
  '.prettierrc.cjs',
  '.prettierrc.mjs',
  '.prettierrc.json',
  'prettier.config.js',
  'prettier.config.mjs',
];

const SUPPORTED_ESLINT = '^9';
const ESLINT_CORE_PACKAGES = ['eslint', '@eslint/js'];

function getMajorVersion(range: string | undefined) {
  const majorMatch = range?.match(/\d+/);
  return majorMatch ? Number(majorMatch[0]) : null;
}

interface ILintAnswer {
  shouldRun: boolean;
  existingFiles: string[];
}

async function askLint(ctx: IProjectContext, io: IModuleIo): Promise<ILintAnswer> {
  const existingFiles = getExistingFiles(ctx.cwd, LINT_CONFIG_FILES);
  if (!existingFiles.length) return { shouldRun: true, existingFiles };
  if (!io.isInteractive) return { shouldRun: io.options.onConflict === 'overwrite', existingFiles };

  const answer = await select({
    message: `ESLint/Prettier config already exists (${existingFiles.join(', ')}). commit-sheriff add-eslint rewrites eslint.config.mjs, .prettierrc.js and the lint-staged block.`,
    options: [
      { value: 'skip', label: 'skip (keep the current lint setup)' },
      {
        value: 'overwrite',
        label: 'run add-eslint (current files are backed up)',
      },
    ],
  });
  if (isCancel(answer)) throw new Error('Cancelled');
  return { shouldRun: answer === 'overwrite', existingFiles };
}

export default defineModule<ILintAnswer>({
  tier: 'core',
  id: 'lint',
  label: 'ESLint + Prettier',
  hint: 'commit-sheriff add-eslint preset and lint-staged',
  detect(ctx) {
    if (isFile(path.join(ctx.cwd, SHERIFF_ESLINT_FILE))) return 'installed';
    return getExistingFiles(ctx.cwd, LINT_CONFIG_FILES).length ? 'partial' : 'missing';
  },
  ask: askLint,
  plan(ctx, answer) {
    const plan = emptyPlan();
    if (!answer.shouldRun) {
      plan.notes.push(
        'ESLint/Prettier left as is. Run `npx commit-sheriff add-eslint` later to adopt the shared preset.',
      );
      return plan;
    }
    plan.devDependencies = {
      'commit-sheriff': `^${getPackageVersion('commit-sheriff')}`,
    };
    plan.backups = [...new Set([...answer.existingFiles, ...OVERWRITTEN_FILES, 'package.json'])];
    plan.commands.push({
      label: 'commit-sheriff add-eslint',
      command: 'npx',
      args: ['commit-sheriff', 'add-eslint'],
    });
    const tooNewPackages = ESLINT_CORE_PACKAGES.filter(
      (name) => (getMajorVersion(ctx.deps[name]) ?? 0) > 9,
    );
    for (const name of tooNewPackages) plan.versionChanges[name] = SUPPORTED_ESLINT;
    if (tooNewPackages.length) {
      plan.notes.push(
        `${tooNewPackages.join(', ')} moved back to ${SUPPORTED_ESLINT}: the commit-sheriff preset (eslint-plugin-react, eslint-plugin-import, eslint-plugin-jsx-a11y) does not run on ESLint 10 yet.`,
      );
    }
    if (!('typescript' in ctx.deps)) plan.devDependencies.typescript = '^5';
    plan.overrides['@vitest/eslint-plugin'] = { typescript: '$typescript' };
    plan.scripts = {
      lint: 'eslint .',
      'lint:fix': 'eslint . --fix',
      format: 'prettier --write .',
    };

    const legacyFiles = answer.existingFiles.filter((fileName) => fileName.startsWith('.eslintrc'));
    if (answer.existingFiles.includes('eslint.config.js')) {
      plan.notes.push(
        'eslint.config.js exists: ESLint reads it before eslint.config.mjs, so the commit-sheriff config is ignored. Move your rules into eslint.config.mjs and delete eslint.config.js (it is in the backup).',
      );
    }
    if (legacyFiles.length) {
      plan.notes.push(
        `Legacy ${legacyFiles.join(', ')} found: ESLint 9 ignores it once eslint.config.mjs exists. Delete it after checking.`,
      );
    }
    if (ctx.pkg.type === 'module') {
      plan.notes.push(
        'package.json has "type": "module": rename .prettierrc.js to .prettierrc.cjs, otherwise Prettier cannot load it.',
      );
    }
    if (ctx.framework === 'next')
      plan.notes.push('Next.js detected: add-eslint folds in next/core-web-vitals rules.');
    return plan;
  },
});
