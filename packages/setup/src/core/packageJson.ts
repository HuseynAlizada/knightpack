import path from 'node:path';

import { readJsonObject, toJsonText, writeFileEnsured } from './fsUtils.js';

import type { IPackageJson } from './types.js';

export interface IPackagePatch {
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
}

export interface IPackagePatchReport {
  addedScripts: string[];
  keptScripts: string[];
  addedDependencies: string[];
  keptDependencies: string[];
  addedDevDependencies: string[];
}

function getAddedEntries(
  current: Record<string, string>,
  wanted: Record<string, string>,
  other: Record<string, string>,
) {
  const added: Record<string, string> = {};
  const kept: string[] = [];
  for (const [name, value] of Object.entries(wanted)) {
    const currentValue = current[name] ?? other[name];
    if (currentValue !== undefined) {
      if (currentValue !== value) kept.push(`${name} (${currentValue}, toolkit: ${value})`);
      continue;
    }
    added[name] = value;
  }
  return { added, kept };
}

function formatAdded(added: Record<string, string>) {
  return Object.entries(added).map(([name, version]) => `${name}@${version}`);
}

export function patchPackageJson(
  cwd: string,
  patch: IPackagePatch,
  isDryRun: boolean,
): IPackagePatchReport {
  const pkgPath = path.join(cwd, 'package.json');
  const pkg = readJsonObject(pkgPath) as IPackageJson;
  const scripts = pkg.scripts ?? {};
  const dependencies = pkg.dependencies ?? {};
  const devDependencies = pkg.devDependencies ?? {};

  const scriptChanges = getAddedEntries(scripts, patch.scripts, {});
  const depChanges = getAddedEntries(dependencies, patch.dependencies, devDependencies);
  const devDepChanges = getAddedEntries(devDependencies, patch.devDependencies, dependencies);

  const addedCount = [scriptChanges, depChanges, devDepChanges].reduce(
    (count, changes) => count + Object.keys(changes.added).length,
    0,
  );
  if (addedCount > 0 && !isDryRun) {
    pkg.scripts = { ...scripts, ...scriptChanges.added };
    if (Object.keys(depChanges.added).length)
      pkg.dependencies = { ...dependencies, ...depChanges.added };
    if (Object.keys(devDepChanges.added).length)
      pkg.devDependencies = { ...devDependencies, ...devDepChanges.added };
    writeFileEnsured(pkgPath, toJsonText(pkg));
  }

  return {
    keptScripts: scriptChanges.kept,
    addedScripts: Object.keys(scriptChanges.added),
    keptDependencies: [...depChanges.kept, ...devDepChanges.kept],
    addedDependencies: formatAdded(depChanges.added),
    addedDevDependencies: formatAdded(devDepChanges.added),
  };
}
