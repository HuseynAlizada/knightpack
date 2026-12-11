import fs from 'node:fs';
import path from 'node:path';

import { getOwnTemplatesDir } from '../core/templates.js';
import { defineModule, emptyPlan } from '../core/defineModule.js';
import { getExistingFiles, isDirectory } from '../core/fsUtils.js';

import type { IProjectContext } from '../core/types.js';

const VITEST_CONFIG_FILES = ['vitest.config.ts', 'vitest.config.mts', 'vitest.config.js'];
const BASE_DEV_DEPENDENCIES: Record<string, string> = {
  msw: '^2.7.0',
  jsdom: '^27.1.0',
  vitest: '~4.0.6',
  '@testing-library/dom': '^10.4.1',
  '@testing-library/react': '^16.3.0',
  '@testing-library/jest-dom': '^6.9.1',
  '@testing-library/user-event': '^14.6.1',
};
const NEXT_DEV_DEPENDENCIES: Record<string, string> = {
  '@vitejs/plugin-react': '^5.0.0',
  'vite-tsconfig-paths': '^5.1.4',
};

function readTemplate(fileName: string, srcPrefix: string) {
  const content = fs.readFileSync(path.join(getOwnTemplatesDir(), 'vitest', fileName), 'utf8');
  return content.replaceAll('{{SRC}}', srcPrefix);
}

function getSrcPrefix(ctx: IProjectContext) {
  return isDirectory(path.join(ctx.cwd, 'src')) ? 'src/' : '';
}

export default defineModule<undefined>({
  tier: 'optional',
  id: 'vitest',
  label: 'Vitest + MSW',
  hint: 'test runner, Testing Library and MSW mock server',
  detect(ctx) {
    const hasVitest = Boolean(ctx.deps.vitest);
    const hasMsw = Boolean(ctx.deps.msw);
    if (hasVitest && hasMsw) return 'installed';
    return hasVitest || hasMsw ? 'partial' : 'missing';
  },
  plan(ctx) {
    const plan = emptyPlan();
    plan.scripts = { test: 'vitest', 'test:run': 'vitest run' };
    if (ctx.deps.vitest) {
      const { vitest: _vitest, ...missingTestDependencies } = BASE_DEV_DEPENDENCIES;
      plan.devDependencies = missingTestDependencies;
      plan.notes.push(
        'Vitest is already set up: config and setup files were left alone, only missing test packages are added.',
      );
      return plan;
    }

    const srcPrefix = getSrcPrefix(ctx);
    const isNext = ctx.framework === 'next';
    const hasViteConfig =
      getExistingFiles(ctx.cwd, ['vite.config.ts', 'vite.config.js', 'vite.config.mts']).length > 0;
    const configTemplate =
      !isNext && hasViteConfig ? 'vitest.config.vite.ts' : 'vitest.config.next.ts';
    const existingVitestConfigs = getExistingFiles(ctx.cwd, VITEST_CONFIG_FILES);
    const configPath = existingVitestConfigs[0] ?? 'vitest.config.ts';

    plan.files.push(
      {
        path: configPath,
        kind: 'text',
        content: readTemplate(configTemplate, srcPrefix),
      },
      {
        path: `${srcPrefix}tests/setup.ts`,
        kind: 'text',
        content: readTemplate('setup.ts', srcPrefix),
      },
      {
        path: `${srcPrefix}mock/server.ts`,
        kind: 'text',
        content: readTemplate('server.ts', srcPrefix),
      },
      {
        path: `${srcPrefix}mock/handlers.ts`,
        kind: 'text',
        content: readTemplate('handlers.ts', srcPrefix),
      },
    );
    plan.devDependencies =
      configTemplate === 'vitest.config.next.ts'
        ? { ...BASE_DEV_DEPENDENCIES, ...NEXT_DEV_DEPENDENCIES }
        : BASE_DEV_DEPENDENCIES;
    if (isDirectory(path.join(ctx.cwd, `${srcPrefix}mock`, 'handlers'))) {
      plan.notes.push(
        `${srcPrefix}mock/handlers/ already exists: point ${srcPrefix}mock/server.ts at it if you keep it.`,
      );
    }
    return plan;
  },
});
