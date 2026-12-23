import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

import { isJsonObject, readJsonObject } from './fsUtils.js';

import type { IPackageJson, IProjectContext, ISheriffConfig, TFramework } from './types.js';

function getFramework(deps: Record<string, string>): TFramework {
  if (deps.next) return 'next';
  if (deps.vite) return 'vite';
  return 'other';
}

function getGitRoot(cwd: string) {
  const rootResult = spawnSync('git', ['rev-parse', '--show-toplevel'], {
    cwd,
    encoding: 'utf8',
  });
  if (rootResult.status !== 0) return null;
  return fs.realpathSync(rootResult.stdout.trim());
}

function toStringList(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function readSheriffConfig(cwd: string, pkg: IPackageJson): ISheriffConfig | null {
  const rcConfig = readJsonObject(path.join(cwd, '.commitsheriffrc.json'));
  const legacyConfig = isJsonObject(pkg.commitGuard) ? pkg.commitGuard : null;
  const sheriffSource = rcConfig ?? legacyConfig;
  if (!sheriffSource || typeof sheriffSource.project !== 'string') return null;
  return {
    project: sheriffSource.project,
    modules: toStringList(sheriffSource.modules),
    useModules: sheriffSource.useModules === true,
  };
}

export function loadProjectContext(cwd: string): IProjectContext {
  const pkg = readJsonObject(path.join(cwd, 'package.json')) as IPackageJson | null;
  if (!pkg) throw new Error(`No readable package.json in ${cwd}`);
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const gitRoot = getGitRoot(cwd);
  return {
    cwd,
    pkg,
    deps,
    framework: getFramework(deps),
    gitRoot,
    isGitRepo: gitRoot !== null,
    isGitRoot: gitRoot === fs.realpathSync(cwd),
    sheriff: readSheriffConfig(cwd, pkg),
  };
}
