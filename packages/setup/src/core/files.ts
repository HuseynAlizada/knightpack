import fs from 'node:fs';
import path from 'node:path';

import { isCancel, select } from '@clack/prompts';

import { containsJson, mergeJson } from './merge.js';
import { parseJson, readText, toJsonText, writeFileEnsured } from './fsUtils.js';

import type { IFileOp, ISetupOptions, TConflictChoice, TFileResult } from './types.js';

type TPromptChoice = TConflictChoice | 'skip-all' | 'overwrite-all';

interface IFileApplyState {
  cwd: string;
  backupDir: string;
  options: ISetupOptions;
  isInteractive: boolean;
  stickyChoice: TConflictChoice | null;
}

export interface IFileReport {
  path: string;
  result: TFileResult;
}

function backupFile(state: IFileApplyState, relativePath: string) {
  const sourcePath = path.join(state.cwd, relativePath);
  const backupPath = path.join(state.cwd, state.backupDir, relativePath);
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  fs.copyFileSync(sourcePath, backupPath);
}

function getMergedContent(op: IFileOp, existing: string) {
  if (op.kind === 'append') return `${existing.replace(/\s*$/, '\n\n')}${op.content.trimStart()}`;
  const existingJson = parseJson(existing);
  const incomingJson = parseJson(op.content);
  if (existingJson === null || incomingJson === null) return null;
  return toJsonText(mergeJson(existingJson, incomingJson));
}

function isJsonContained(existing: string, incoming: string) {
  const existingJson = parseJson(existing);
  const incomingJson = parseJson(incoming);
  return existingJson !== null && incomingJson !== null && containsJson(existingJson, incomingJson);
}

function getChoiceOptions(op: IFileOp) {
  const canMerge = op.kind !== 'text';
  const mergeLabel =
    op.kind === 'append' ? 'merge (append the block)' : 'merge (keep yours, add missing keys)';
  const mergeOptions = canMerge ? [{ value: 'merge' as const, label: mergeLabel }] : [];
  return [
    ...mergeOptions,
    { value: 'skip' as const, label: 'skip (keep the current file)' },
    { value: 'overwrite' as const, label: 'overwrite (a backup is kept)' },
    { value: 'skip-all' as const, label: 'skip this and every other conflict' },
    {
      value: 'overwrite-all' as const,
      label: 'overwrite this and every other conflict',
    },
  ];
}

async function askChoice(state: IFileApplyState, op: IFileOp): Promise<TConflictChoice> {
  if (state.stickyChoice) return state.stickyChoice;
  if (!state.isInteractive) return state.options.onConflict ?? 'skip';

  const answer = await select<TPromptChoice>({
    message: `${op.path} already exists and differs. What should happen?`,
    options: getChoiceOptions(op),
  });
  if (isCancel(answer)) throw new Error('Cancelled');
  if (answer === 'skip-all') state.stickyChoice = 'skip';
  if (answer === 'overwrite-all') state.stickyChoice = 'overwrite';
  if (answer === 'skip-all') return 'skip';
  if (answer === 'overwrite-all') return 'overwrite';
  return answer;
}

function resolveChoice(op: IFileOp, choice: TConflictChoice): TConflictChoice {
  if (choice === 'merge' && op.kind === 'text') return 'skip';
  return choice;
}

async function applyOne(state: IFileApplyState, op: IFileOp): Promise<TFileResult> {
  const targetPath = path.join(state.cwd, op.path);
  const existing = readText(targetPath);

  if (existing === null) {
    const initialContent = op.kind === 'append' ? op.content.trimStart() : op.content;
    if (!state.options.dryRun) writeFileEnsured(targetPath, initialContent, op.mode);
    return 'created';
  }
  if (op.onlyIfMissing) return 'kept';
  if (existing === op.content) return 'unchanged';
  if (op.isManaged) {
    if (!state.options.dryRun) writeFileEnsured(targetPath, op.content, op.mode);
    return 'overwritten';
  }
  if (op.kind === 'append' && op.marker && existing.includes(op.marker)) return 'unchanged';
  if (op.kind === 'append') {
    if (state.options.dryRun) return 'appended';
    backupFile(state, op.path);
    writeFileEnsured(targetPath, getMergedContent(op, existing) ?? existing, op.mode);
    return 'appended';
  }
  if (op.kind === 'json' && isJsonContained(existing, op.content)) return 'unchanged';
  if (state.options.dryRun) return 'conflict';

  const choice = resolveChoice(op, await askChoice(state, op));
  if (choice === 'skip') return 'skipped';
  if (choice === 'overwrite') {
    backupFile(state, op.path);
    writeFileEnsured(targetPath, op.content, op.mode);
    return 'overwritten';
  }

  const mergedContent = getMergedContent(op, existing);
  if (mergedContent === null) return 'skipped';
  if (mergedContent === existing) return 'unchanged';
  backupFile(state, op.path);
  writeFileEnsured(targetPath, mergedContent, op.mode);
  return 'merged';
}

export async function applyFileOps(
  cwd: string,
  fileOps: IFileOp[],
  setup: { options: ISetupOptions; isInteractive: boolean; backupDir: string },
) {
  const state: IFileApplyState = { cwd, stickyChoice: null, ...setup };
  const reports: IFileReport[] = [];
  for (const op of fileOps) {
    reports.push({ path: op.path, result: await applyOne(state, op) });
  }
  return reports;
}

export function backupPaths(cwd: string, backupDir: string, relativePaths: string[]) {
  const state = { cwd, backupDir } as IFileApplyState;
  const existingPaths = relativePaths.filter(
    (relativePath) => readText(path.join(cwd, relativePath)) !== null,
  );
  existingPaths.forEach((relativePath) => backupFile(state, relativePath));
  return existingPaths.length;
}
