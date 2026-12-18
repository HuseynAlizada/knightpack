import path from 'node:path';
import { parseArgs } from 'node:util';

import { MODULES } from './modules/registry.js';
import { getInvalidKeys, isValidKey, parseKeyList } from './core/sheriffKeys.js';

import type { ISetupOptions, TConflictChoice, TModuleId } from './core/types.js';

const CONFLICT_CHOICES: TConflictChoice[] = ['skip', 'overwrite', 'merge'];

export const HELP_TEXT = `Usage: npx knightkit [options]

Options:
  --yes                 No questions. Core parts + optional parts already in the project.
  --only=a,b            Only these parts: ${MODULES.map((toolkitModule) => toolkitModule.id).join(', ')}
  --project=KEY         Jira project key for .commitsheriffrc.json (e.g. ECISP)
  --modules=A,B         Module list for branches and commits (turns useModules on)
  --on-conflict=MODE    skip | overwrite | merge for existing files (default with --yes: skip)
  --dry-run             Show what would change, write nothing
  --no-install          Do not run npm install or post-install commands
  --cwd=DIR             Project folder (default: current folder)
  -h, --help            Show this help
`;

export interface IParsedArgs {
  cwd: string;
  isHelp: boolean;
  options: ISetupOptions;
}

function splitList(rawValue: string | undefined) {
  if (rawValue === undefined) return null;
  return rawValue
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseModules(rawModules: string | undefined) {
  if (rawModules === undefined) return null;
  const moduleNames = parseKeyList(rawModules);
  const invalidModules = getInvalidKeys(moduleNames);
  if (invalidModules.length)
    throw new Error(`Not a module name in --modules: ${invalidModules.join(', ')}`);
  return moduleNames;
}

function parseProject(rawProject: string | undefined) {
  if (rawProject === undefined) return null;
  const projectKey = rawProject.trim().toUpperCase();
  if (!isValidKey(projectKey)) {
    throw new Error(
      `--project must be letters and digits starting with a letter, e.g. ECISP (got "${rawProject}")`,
    );
  }
  return projectKey;
}

function parseOnly(rawValue: string | undefined): TModuleId[] | null {
  const requestedIds = splitList(rawValue);
  if (!requestedIds) return null;
  const knownIds = new Set<string>(MODULES.map((toolkitModule) => toolkitModule.id));
  const unknownIds = requestedIds.filter((moduleId) => !knownIds.has(moduleId));
  if (unknownIds.length) throw new Error(`Unknown part in --only: ${unknownIds.join(', ')}`);
  return requestedIds as TModuleId[];
}

function parseConflict(rawValue: string | undefined): TConflictChoice | null {
  if (rawValue === undefined) return null;
  if (!CONFLICT_CHOICES.includes(rawValue as TConflictChoice)) {
    throw new Error(`--on-conflict must be one of: ${CONFLICT_CHOICES.join(', ')}`);
  }
  return rawValue as TConflictChoice;
}

export function parseCliArgs(argv: string[]): IParsedArgs {
  const { values } = parseArgs({
    args: argv,
    strict: true,
    options: {
      yes: { type: 'boolean', short: 'y', default: false },
      only: { type: 'string' },
      project: { type: 'string' },
      modules: { type: 'string' },
      'on-conflict': { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
      'no-install': { type: 'boolean', default: false },
      cwd: { type: 'string' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  return {
    isHelp: values.help,
    cwd: path.resolve(values.cwd ?? process.cwd()),
    options: {
      yes: values.yes,
      dryRun: values['dry-run'],
      install: !values['no-install'],
      only: parseOnly(values.only),
      project: parseProject(values.project),
      onConflict: parseConflict(values['on-conflict']),
      modules: parseModules(values.modules),
    },
  };
}
