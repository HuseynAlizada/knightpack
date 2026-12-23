import { intro, isCancel, log, multiselect, note, outro } from '@clack/prompts';

import { MODULES } from './modules/registry.js';
import { emptyPlan } from './core/defineModule.js';
import { loadProjectContext } from './core/context.js';
import { patchPackageJson } from './core/packageJson.js';
import { formatCommand, runCommand } from './core/exec.js';
import { applyFileOps, backupPaths } from './core/files.js';
import { formatFileReports, formatPackageReport, formatStatus } from './report.js';

import type {
  IPostStep,
  IModulePlan,
  ISetupOptions,
  TDetectStatus,
  IRegisteredModule,
} from './core/types.js';

interface IDetectedModule {
  hint: string;
  status: TDetectStatus;
  toolkitModule: IRegisteredModule;
}

const GITIGNORE_BLOCK = '\n.knightkit-backup/\n';

async function selectModules(
  detected: IDetectedModule[],
  options: ISetupOptions,
  isInteractive: boolean,
) {
  if (options.only)
    return detected.filter(({ toolkitModule }) => options.only?.includes(toolkitModule.id));

  const core = detected.filter(({ toolkitModule }) => toolkitModule.tier === 'core');
  const optional = detected.filter(({ toolkitModule }) => toolkitModule.tier === 'optional');
  const presentOptional = optional.filter(({ status }) => status !== 'missing');
  if (!isInteractive || !optional.length) return [...core, ...presentOptional];

  const chosenIds = await multiselect<string>({
    message: `Core parts are always set up (${core.map(({ toolkitModule }) => toolkitModule.label).join(', ')}). Optional parts:`,
    required: false,
    initialValues: presentOptional.map(({ toolkitModule }) => toolkitModule.id),
    options: optional.map(({ toolkitModule, status, hint }) => ({
      value: toolkitModule.id,
      label: toolkitModule.label,
      hint: `${hint} · ${formatStatus(status)}`,
    })),
  });
  if (isCancel(chosenIds)) throw new Error('Cancelled');
  return [...core, ...optional.filter(({ toolkitModule }) => chosenIds.includes(toolkitModule.id))];
}

function combinePlans(plans: IModulePlan[]): IModulePlan {
  const seenPaths = new Set<string>();
  return plans.reduce<IModulePlan>(
    (combined, plan) => ({
      notes: [...combined.notes, ...plan.notes],
      postSteps: [...combined.postSteps, ...plan.postSteps],
      backups: [...new Set([...combined.backups, ...plan.backups])],
      commands: [...combined.commands, ...plan.commands],
      scripts: { ...combined.scripts, ...plan.scripts },
      dependencies: { ...combined.dependencies, ...plan.dependencies },
      devDependencies: { ...combined.devDependencies, ...plan.devDependencies },
      overrides: { ...combined.overrides, ...plan.overrides },
      versionChanges: { ...combined.versionChanges, ...plan.versionChanges },
      files: [
        ...combined.files,
        ...plan.files.filter((op) => !seenPaths.has(op.path) && Boolean(seenPaths.add(op.path))),
      ],
    }),
    emptyPlan(),
  );
}

function runInstallSteps(cwd: string, plan: IModulePlan, hasNewDependencies: boolean) {
  const failedSteps: string[] = [];
  if (hasNewDependencies) {
    log.step('npm install');
    if (!runCommand(cwd, { label: 'npm install', command: 'npm', args: ['install'] })) {
      const skippedCommands = plan.commands.map(formatCommand);
      log.warn(`Skipped after the failed install: ${skippedCommands.join(', ')}`);
      return ['npm install', ...skippedCommands];
    }
  }
  for (const command of plan.commands) {
    log.step(command.label);
    if (!runCommand(cwd, command)) failedSteps.push(formatCommand(command));
  }
  return failedSteps;
}

function runPostSteps(cwd: string, postSteps: IPostStep[]) {
  const manualNotes: string[] = [];
  for (const postStep of postSteps) {
    log.step(postStep.label);
    try {
      const resultMessage = postStep.run(cwd);
      log.info(resultMessage ?? 'nothing to do');
    } catch (error) {
      log.warn(
        `${postStep.label} failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      manualNotes.push(postStep.manualNote);
    }
  }
  return manualNotes;
}

export async function runSetup(cwd: string, options: ISetupOptions) {
  const isInteractive = !options.yes && Boolean(process.stdin.isTTY);
  intro(options.dryRun ? 'knightkit (dry run)' : 'knightkit');

  const ctx = loadProjectContext(cwd);
  const detected = MODULES.map((toolkitModule) => ({
    toolkitModule,
    status: toolkitModule.detect(ctx),
    hint: typeof toolkitModule.hint === 'function' ? toolkitModule.hint(ctx) : toolkitModule.hint,
  }));
  note(
    detected
      .map(({ toolkitModule, status }) => `${formatStatus(status).padEnd(12)} ${toolkitModule.label}`)
      .join('\n'),
    `${ctx.pkg.name ?? cwd} · ${ctx.framework}`,
  );

  const selected = await selectModules(detected, options, isInteractive);
  if (!selected.length) {
    outro('Nothing selected.');
    return;
  }

  const io = { options, isInteractive };
  const plans: IModulePlan[] = [];
  for (const { toolkitModule } of selected) {
    log.step(toolkitModule.label);
    plans.push(await toolkitModule.resolve(ctx, io));
  }
  const plan = combinePlans(plans);
  const backupDir = `.knightkit-backup/${new Date().toISOString().replace(/[:.]/g, '-')}`;
  plan.files.push({
    path: '.gitignore',
    kind: 'append',
    marker: '.knightkit-backup/',
    content: GITIGNORE_BLOCK,
  });

  const backedUpCount = options.dryRun ? 0 : backupPaths(cwd, backupDir, plan.backups);
  const fileReports = await applyFileOps(cwd, plan.files, { options, isInteractive, backupDir });
  note(formatFileReports(fileReports, options.dryRun), 'Files');

  const packageReport = patchPackageJson(cwd, plan, options.dryRun);
  note(
    formatPackageReport(packageReport),
    options.dryRun ? 'package.json (would change)' : 'package.json',
  );

  const hasNewDependencies =
    packageReport.addedDependencies.length +
      packageReport.addedDevDependencies.length +
      packageReport.addedOverrides.length +
      packageReport.changedVersions.length >
    0;
  const pendingCommands = [
    ...(hasNewDependencies ? ['npm install'] : []),
    ...plan.commands.map(formatCommand),
  ];
  const postStepNotes = plan.postSteps.map(({ manualNote }) => manualNote);
  if (options.dryRun) {
    const plannedSteps = [...pendingCommands, ...plan.postSteps.map(({ label }) => label)];
    if (plannedSteps.length) note(plannedSteps.join('\n'), 'Would run');
  } else if (!options.install) {
    if (pendingCommands.length) note(pendingCommands.join('\n'), 'Run these yourself');
    plan.notes.push(...postStepNotes);
  } else {
    const failedSteps = runInstallSteps(cwd, plan, hasNewDependencies);
    if (failedSteps.length) {
      log.error(`Failed: ${failedSteps.join(', ')}`);
      plan.notes.push(...postStepNotes);
    } else {
      plan.notes.push(...runPostSteps(cwd, plan.postSteps));
    }
  }

  if (plan.notes.length) note(plan.notes.map((line) => `• ${line}`).join('\n'), 'Next steps');
  if (options.dryRun) {
    outro('Dry run finished. Nothing was written.');
    return;
  }
  const hasBackups =
    backedUpCount > 0 ||
    fileReports.some(({ result }) => ['overwritten', 'merged', 'appended'].includes(result));
  outro(hasBackups ? `Done. Replaced files are backed up in ${backupDir}/` : 'Done.');
}
