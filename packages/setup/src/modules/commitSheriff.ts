import fs from 'node:fs';
import path from 'node:path';

import { confirm, isCancel, text } from '@clack/prompts';

import { isDirectory, isFile, readText, toJsonText } from '../core/fsUtils.js';
import { getPackageDir, getPackageVersion } from '../core/templates.js';
import { defineModule, emptyPlan } from '../core/defineModule.js';

import type { IModuleIo, IProjectContext, ISheriffConfig } from '../core/types.js';

const HOOK_NAMES = ['pre-commit', 'commit-msg'];
const BRANCH_TYPES = [
  'feature',
  'bugfix',
  'hotfix',
  'improvement',
  'refactor',
  'release',
  'chore',
  'docs',
  'test',
  'spike',
];
const COMMIT_TYPES = [
  'feat',
  'fix',
  'docs',
  'style',
  'refactor',
  'test',
  'chore',
  'perf',
  'ci',
  'build',
  'revert',
];
const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9]*$/;

function unwrap<TValue>(value: TValue): Exclude<TValue, symbol> {
  if (isCancel(value)) throw new Error('Cancelled');
  return value as Exclude<TValue, symbol>;
}

function parseModuleList(rawModules: string) {
  return rawModules
    .split(',')
    .map((moduleName) => moduleName.trim().toUpperCase())
    .filter(Boolean);
}

function validateModuleList(value: string | undefined) {
  const invalidModules = parseModuleList(value ?? '').filter(
    (moduleName) => !PROJECT_KEY_PATTERN.test(moduleName),
  );
  return invalidModules.length
    ? `Not a module name: ${invalidModules.join(', ')}. Use letters and digits starting with a letter, e.g. PRO, AUTH`
    : undefined;
}

function validateProjectKey(value: string | undefined) {
  return PROJECT_KEY_PATTERN.test(value ?? '')
    ? undefined
    : 'Use uppercase letters and digits, e.g. ECISP';
}

async function askSheriffConfig(ctx: IProjectContext, io: IModuleIo): Promise<ISheriffConfig> {
  const existing = ctx.sheriff;
  const flagModules = io.options.modules;
  const knownProject = io.options.project ?? existing?.project;
  const fallback: ISheriffConfig = {
    project: knownProject ?? 'PROJ',
    modules: flagModules ?? existing?.modules ?? [],
    useModules: flagModules ? flagModules.length > 0 : (existing?.useModules ?? false),
  };
  if (!io.isInteractive) return fallback;

  const project = unwrap(
    await text({
      message: 'Jira project key',
      initialValue: knownProject,
      placeholder: knownProject ? undefined : 'e.g. ECISP',
      validate: validateProjectKey,
    }),
  );
  const useModules = unwrap(
    await confirm({
      message: 'Do branches and commits carry a module ([MODULE])?',
      initialValue: fallback.useModules,
    }),
  );
  if (!useModules) return { project, useModules, modules: [] };

  const rawModules = unwrap(
    await text({
      message: 'Modules (comma separated, empty = any uppercase module)',
      validate: validateModuleList,
      initialValue: fallback.modules.join(', '),
    }),
  );
  return { project, useModules, modules: parseModuleList(rawModules) };
}

function getHookFiles() {
  const templatesDir = path.join(getPackageDir('commit-sheriff'), 'templates');
  return HOOK_NAMES.map((hookName) => ({
    mode: 0o755,
    kind: 'text' as const,
    path: `.husky/${hookName}`,
    content: fs.readFileSync(path.join(templatesDir, hookName), 'utf8'),
  }));
}

export default defineModule<ISheriffConfig>({
  tier: 'core',
  id: 'commit-sheriff',
  label: 'commit-sheriff',
  hint: 'husky hooks, branch and commit format checks',
  detect(ctx) {
    const hasPackage = Boolean(ctx.deps['commit-sheriff']);
    const hasConfig = isFile(path.join(ctx.cwd, '.commitsheriffrc.json'));
    if (hasPackage && hasConfig) return 'installed';
    return hasPackage || hasConfig || isDirectory(path.join(ctx.cwd, '.husky'))
      ? 'partial'
      : 'missing';
  },
  ask: askSheriffConfig,
  plan(ctx, sheriffConfig) {
    const plan = emptyPlan();
    const rcConfig = {
      ...sheriffConfig,
      branchTypes: BRANCH_TYPES,
      types: COMMIT_TYPES,
    };
    plan.files.push(...getHookFiles(), {
      path: '.commitsheriffrc.json',
      kind: 'json',
      content: toJsonText(rcConfig),
    });
    plan.devDependencies = {
      husky: '^9.1.7',
      'commit-sheriff': `^${getPackageVersion('commit-sheriff')}`,
    };
    plan.scripts = { prepare: 'husky' };

    const currentPrepare = ctx.pkg.scripts?.prepare;
    if (currentPrepare && currentPrepare !== 'husky') {
      plan.notes.push(`package.json "prepare" is "${currentPrepare}"; husky 9 expects "husky".`);
    }
    if (ctx.isGitRepo)
      plan.commands.push({
        label: 'Activate husky hooks',
        command: 'npx',
        args: ['husky'],
      });
    if (!ctx.isGitRepo)
      plan.notes.push(
        'Not a git repository: husky hooks activate after `git init` + `npm install`.',
      );
    if (sheriffConfig.project === 'PROJ')
      plan.notes.push('Project key is the placeholder "PROJ": set it in .commitsheriffrc.json.');
    const huskyInternalDir = path.join(ctx.cwd, '.husky', '_');
    const isHusky8Layout =
      readText(path.join(huskyInternalDir, 'husky.sh')) !== null &&
      readText(path.join(huskyInternalDir, 'h')) === null;
    if (isHusky8Layout) {
      plan.notes.push(
        'Old husky 8 layout found (.husky/_/husky.sh): the hooks need a shebang line to run under husky 8.',
      );
    }
    return plan;
  },
});
