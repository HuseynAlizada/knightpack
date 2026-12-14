import type { IFileReport } from './core/files.js';
import type { IPackagePatchReport } from './core/packageJson.js';
import type { TDetectStatus, TFileResult } from './core/types.js';

const STATUS_LABELS: Record<TDetectStatus, string> = {
  installed: '✔ installed',
  partial: '◐ partial',
  missing: '✖ missing',
};

const RESULT_LABELS: Record<TFileResult, string> = {
  created: 'created',
  unchanged: 'unchanged',
  overwritten: 'overwritten',
  merged: 'merged',
  appended: 'appended',
  skipped: 'skipped (conflict)',
  kept: 'kept (exists)',
  conflict: 'conflict — will ask',
};

export function formatStatus(status: TDetectStatus) {
  return STATUS_LABELS[status];
}

export function formatFileReports(fileReports: IFileReport[], isDryRun: boolean) {
  const unprefixedResults: TFileResult[] = ['unchanged', 'conflict', 'kept'];
  return fileReports
    .map((report) => {
      const label = RESULT_LABELS[report.result];
      const shouldPrefix = isDryRun && !unprefixedResults.includes(report.result);
      return `${(shouldPrefix ? `would be ${label}` : label).padEnd(28)} ${report.path}`;
    })
    .join('\n');
}

export function formatPackageReport(packageReport: IPackagePatchReport) {
  const lines = [
    packageReport.addedScripts.length && `scripts added: ${packageReport.addedScripts.join(', ')}`,
    packageReport.keptScripts.length &&
      `scripts kept as they were: ${packageReport.keptScripts.join(', ')}`,
    packageReport.addedDependencies.length &&
      `dependencies added: ${packageReport.addedDependencies.join(', ')}`,
    packageReport.addedDevDependencies.length &&
      `devDependencies added: ${packageReport.addedDevDependencies.join(', ')}`,
    packageReport.changedVersions.length &&
      `versions changed: ${packageReport.changedVersions.join(', ')}`,
    packageReport.addedOverrides.length &&
      `overrides added: ${packageReport.addedOverrides.join(', ')}`,
    packageReport.keptDependencies.length &&
      `versions kept: ${packageReport.keptDependencies.join(', ')}`,
  ];
  const presentLines = lines.filter((line): line is string => typeof line === 'string');
  return presentLines.length ? presentLines.join('\n') : 'no changes';
}
