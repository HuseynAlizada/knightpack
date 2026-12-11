import path from 'node:path';

import { readJsonObject, toJsonText, writeFileEnsured } from './fsUtils.js';

import type { IPackageJson } from './types.js';

export interface IPackagePatch {
  scripts: Record<string, string>;
  devDependencies: Record<string, string>;
}

export interface IPackagePatchReport {
  addedScripts: string[];
  keptScripts: string[];
  addedDependencies: string[];
  keptDependencies: string[];
}

function getAddedEntries(
  current: Record<string, string>,
  wanted: Record<string, string>,
  hasDep: (name: string) => boolean,
) {
  const added: Record<string, string> = {};
  const kept: string[] = [];
  for (const [name, value] of Object.entries(wanted)) {
    if (hasDep(name) || name in current) {
      if (current[name] !== value) kept.push(`${name} (${current[name] ?? 'in dependencies'})`);
      continue;
    }
    added[name] = value;
  }
  return { added, kept };
}

export function patchPackageJson(
  cwd: string,
  patch: IPackagePatch,
  isDryRun: boolean,
): IPackagePatchReport {
  const pkgPath = path.join(cwd, 'package.json');
  const pkg = readJsonObject(pkgPath) as IPackageJson;
  const scripts = pkg.scripts ?? {};
  const devDependencies = pkg.devDependencies ?? {};
  const dependencies = pkg.dependencies ?? {};

  const scriptChanges = getAddedEntries(scripts, patch.scripts, () => false);
  const depChanges = getAddedEntries(
    devDependencies,
    patch.devDependencies,
    (name) => name in dependencies,
  );

  const hasChanges =
    Object.keys(scriptChanges.added).length + Object.keys(depChanges.added).length > 0;
  if (hasChanges && !isDryRun) {
    pkg.scripts = { ...scripts, ...scriptChanges.added };
    pkg.devDependencies = { ...devDependencies, ...depChanges.added };
    writeFileEnsured(pkgPath, toJsonText(pkg));
  }

  return {
    keptScripts: scriptChanges.kept,
    keptDependencies: depChanges.kept,
    addedScripts: Object.keys(scriptChanges.added),
    addedDependencies: Object.entries(depChanges.added).map(
      ([name, version]) => `${name}@${version}`,
    ),
  };
}
