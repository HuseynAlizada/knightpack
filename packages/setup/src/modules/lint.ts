import path from 'node:path';
import { renameSync, rmSync, writeFileSync } from 'node:fs';

import { isCancel, select } from '@clack/prompts';

import { getExistingFiles, isFile, readText } from '../core/fsUtils.js';
import { FLAT_CONFIG_FILES, extendEslintExport } from '../core/eslintConfig.js';

import {
  SHERIFF_ESLINT_FILE,
  OVERWRITTEN_FILES,
  OTHER_PRETTIER_FILES,
  LINT_CONFIG_FILES,
  SHADOWING_ESLINT_FILE,
  OWNED_FLAT_CONFIGS,
  SHERIFF_PRETTIER_FILE,
  PRETTIER_FILE,
  ESLINT_ENTRY_FILE,
  PROJECT_SERVICE_MARKER,
  PROJECT_SERVICE_ENTRY,
  BACKUP_IGNORE,
  GENERATED_CONFIGS_IGNORE,
  GENERATED_IGNORES,
  GENERATED_CONFIGS_ENTRY,
  SUPPORTED_ESLINT,
  SUPPORTED_TYPESCRIPT,
  ESLINT_CORE_PACKAGES,
} from './lint.const.js';
import { getPackageVersion } from '../core/templates.js';
import { defineModule, emptyPlan } from '../core/defineModule.js';

import type { IModuleIo, IPostStep, IProjectContext } from '../core/types.js';

function getMajorVersion(range: string | undefined) {
  const majorMatch = range?.match(/\d+/);
  return majorMatch ? Number(majorMatch[0]) : null;
}

function renamePrettierConfig(cwd: string) {
  const sheriffPrettierPath = path.join(cwd, SHERIFF_PRETTIER_FILE);
  if (!isFile(sheriffPrettierPath)) return null;
  renameSync(sheriffPrettierPath, path.join(cwd, PRETTIER_FILE));
  return `${SHERIFF_PRETTIER_FILE} renamed to ${PRETTIER_FILE}`;
}

function removeOtherPrettierConfigs(cwd: string) {
  if (!isFile(path.join(cwd, PRETTIER_FILE))) return null;
  const otherFiles = getExistingFiles(cwd, OTHER_PRETTIER_FILES);
  for (const fileName of otherFiles) rmSync(path.join(cwd, fileName));
  return otherFiles.length
    ? `removed ${otherFiles.join(', ')} so Prettier reads ${PRETTIER_FILE} (the old files are in .knightkit-backup/)`
    : null;
}

function removeShadowingEslintConfig(cwd: string) {
  const shadowingPath = path.join(cwd, SHADOWING_ESLINT_FILE);
  if (!isFile(shadowingPath)) return null;
  rmSync(shadowingPath);
  return `${SHADOWING_ESLINT_FILE} removed so ESLint reads eslint.config.mjs (the old file is in .knightkit-backup/; copy any rule you still need, e.g. react-refresh, into eslint.config.mjs)`;
}

function getMissingEslintEntries(entryText: string) {
  const missingEntries: string[] = [];
  if (!entryText.includes(PROJECT_SERVICE_MARKER)) missingEntries.push(PROJECT_SERVICE_ENTRY);
  if (!entryText.includes(BACKUP_IGNORE)) missingEntries.push(GENERATED_CONFIGS_ENTRY);
  return missingEntries;
}

function useTypescriptProjectService(cwd: string) {
  const entryPath = path.join(cwd, ESLINT_ENTRY_FILE);
  const entryText = readText(entryPath);
  if (entryText === null) return null;
  const missingEntries = getMissingEslintEntries(entryText);
  if (!missingEntries.length) return null;
  writeFileSync(
    entryPath,
    extendEslintExport({
      entryText,
      importLine: '',
      entryName: ESLINT_ENTRY_FILE,
      extraEntries: missingEntries,
      configName: 'sheriffConfig',
    }),
  );
  return `${ESLINT_ENTRY_FILE} reads TypeScript through the project service (works with tsconfig references) and skips the generated ${GENERATED_CONFIGS_IGNORE} files and ${BACKUP_IGNORE}`;
}

function hasMissingEslintEntries(cwd: string) {
  if (!isFile(path.join(cwd, SHERIFF_ESLINT_FILE))) return false;
  const entryText = readText(path.join(cwd, ESLINT_ENTRY_FILE));
  return entryText !== null && getMissingEslintEntries(entryText).length > 0;
}

const projectServiceStep: IPostStep = {
  label: 'let ESLint find every tsconfig',
  manualNote: `In ${ESLINT_ENTRY_FILE}, set parserOptions { projectService: true, tsconfigRootDir: import.meta.dirname } for TypeScript files; the preset's project: true fails on a tsconfig.json that only has references. Also add { ${GENERATED_IGNORES} }: the generated config files and backups are not in any tsconfig.`,
  run: useTypescriptProjectService,
};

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
      if (hasMissingEslintEntries(ctx.cwd)) {
        plan.backups.push(ESLINT_ENTRY_FILE);
        plan.postSteps.push(projectServiceStep);
        return plan;
      }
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
    if ((getMajorVersion(ctx.deps.typescript) ?? 0) > 6) {
      plan.versionChanges.typescript = SUPPORTED_TYPESCRIPT;
      plan.notes.push(
        `typescript moved back to ${SUPPORTED_TYPESCRIPT}: typescript-eslint (used by the commit-sheriff preset) does not run on TypeScript 7 yet. TypeScript 6 builds the same code.`,
      );
    }
    plan.overrides['@vitest/eslint-plugin'] = { typescript: '$typescript' };
    plan.scripts = {
      lint: 'eslint .',
      'lint:fix': 'eslint . --fix',
      format: 'prettier --write .',
    };

    const legacyFiles = answer.existingFiles.filter(
      (fileName) =>
        fileName.startsWith('.eslintrc') ||
        (FLAT_CONFIG_FILES.includes(fileName) && !OWNED_FLAT_CONFIGS.includes(fileName)),
    );
    plan.postSteps.push({
      label: `rename ${SHERIFF_PRETTIER_FILE} to ${PRETTIER_FILE}`,
      manualNote: `Rename ${SHERIFF_PRETTIER_FILE} to ${PRETTIER_FILE}: it works with and without "type": "module".`,
      run: renamePrettierConfig,
    });
    const otherPrettierFiles = answer.existingFiles.filter((fileName) =>
      OTHER_PRETTIER_FILES.includes(fileName),
    );
    if (otherPrettierFiles.length) {
      plan.postSteps.push({
        label: 'remove the other Prettier configs',
        manualNote: `Prettier reads ${otherPrettierFiles.join(', ')} instead of ${PRETTIER_FILE} (or alongside it). Keep one config: move your options into ${PRETTIER_FILE} and delete the others (they are in the backup).`,
        run: removeOtherPrettierConfigs,
      });
    }
    if ('prettier' in ctx.pkg) {
      plan.notes.push(
        `package.json has a "prettier" key: Prettier reads it before ${PRETTIER_FILE}, so the team format is not used. Move what you need into ${PRETTIER_FILE} and delete the key.`,
      );
    }
    plan.postSteps.push(projectServiceStep);
    if (answer.existingFiles.includes(SHADOWING_ESLINT_FILE)) {
      plan.postSteps.push({
        label: `remove ${SHADOWING_ESLINT_FILE}`,
        manualNote: `${SHADOWING_ESLINT_FILE} exists: ESLint reads it before eslint.config.mjs, so the commit-sheriff config is ignored. Move your rules into eslint.config.mjs and delete ${SHADOWING_ESLINT_FILE} (it is in the backup).`,
        run: removeShadowingEslintConfig,
      });
    }
    if (legacyFiles.length) {
      plan.notes.push(
        `${legacyFiles.join(', ')} found: ESLint reads eslint.config.mjs before it, so it is no longer used. Move any rule you need into eslint.config.mjs and delete it.`,
      );
    }
    const currentLintScript = ctx.pkg.scripts?.lint;
    if (currentLintScript && !currentLintScript.includes('eslint')) {
      plan.notes.push(
        `The "lint" script runs "${currentLintScript}" and is kept. The team rules run through ESLint: "npm run lint:fix" and the pre-commit hook.`,
      );
    }
    if (ctx.framework === 'next')
      plan.notes.push('Next.js detected: add-eslint folds in next/core-web-vitals rules.');
    return plan;
  },
});
