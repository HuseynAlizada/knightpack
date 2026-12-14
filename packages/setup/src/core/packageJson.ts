import path from 'node:path';

import { isJsonObject, readJsonObject, toJsonText, writeFileEnsured } from './fsUtils.js';

import type { IPackageJson } from './types.js';

export interface IPackagePatch {
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  overrides: Record<string, Record<string, string>>;
  versionChanges: Record<string, string>;
}

export interface IPackagePatchReport {
  addedScripts: string[];
  keptScripts: string[];
  addedDependencies: string[];
  keptDependencies: string[];
  addedOverrides: string[];
  changedVersions: string[];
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

function changeVersions(pkg: IPackageJson, versionChanges: Record<string, string>) {
  const changed: string[] = [];
  for (const [name, version] of Object.entries(versionChanges)) {
    const section = pkg.dependencies?.[name] !== undefined ? pkg.dependencies : pkg.devDependencies;
    const currentVersion = section?.[name];
    if (!section || currentVersion === undefined || currentVersion === version) continue;
    section[name] = version;
    changed.push(`${name} ${currentVersion} → ${version}`);
  }
  return changed;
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
  const overrides = isJsonObject(pkg.overrides) ? pkg.overrides : {};
  const addedOverrides = Object.keys(patch.overrides).filter((name) => !(name in overrides));

  const addedCount = [scriptChanges, depChanges, devDepChanges].reduce(
    (count, changes) => count + Object.keys(changes.added).length,
    0,
  );
  const changedVersions = changeVersions(
    isDryRun ? structuredClone(pkg) : pkg,
    patch.versionChanges,
  );
  if (addedCount + addedOverrides.length + changedVersions.length > 0 && !isDryRun) {
    pkg.scripts = { ...scripts, ...scriptChanges.added };
    if (Object.keys(depChanges.added).length)
      pkg.dependencies = { ...dependencies, ...depChanges.added };
    if (Object.keys(devDepChanges.added).length)
      pkg.devDependencies = { ...devDependencies, ...devDepChanges.added };
    for (const name of addedOverrides) overrides[name] = patch.overrides[name];
    if (addedOverrides.length) pkg.overrides = overrides;
    writeFileEnsured(pkgPath, toJsonText(pkg));
  }

  return {
    addedOverrides,
    changedVersions,
    keptScripts: scriptChanges.kept,
    addedScripts: Object.keys(scriptChanges.added),
    keptDependencies: [...depChanges.kept, ...devDepChanges.kept],
    addedDependencies: formatAdded(depChanges.added),
    addedDevDependencies: formatAdded(devDepChanges.added),
  };
}
