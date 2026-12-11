import fs from 'node:fs';
import path from 'node:path';

import { isCancel, multiselect } from '@clack/prompts';

import { getPackageDir, getPackageVersion } from '../core/templates.js';
import { defineModule, emptyPlan } from '../core/defineModule.js';
import { isDirectory, isFile, listFilesRecursive, toJsonText } from '../core/fsUtils.js';

import type { IFileOp, IModuleIo, IProjectContext } from '../core/types.js';

type TPlaybookProfile = 'base' | 'ecis-react';

const PLAYBOOK_PACKAGE = '@naic/claude-playbook';
const MARKER_FILE = '.claude/naic-playbook.json';
const PROFILE_LABELS: Record<TPlaybookProfile, string> = {
  base: 'base — general rules, agents, git/jira skills',
  'ecis-react': 'ecis-react — antd + styled-components + api-layer conventions (ECIS stack)',
};

function getSuggestedProfiles(ctx: IProjectContext): TPlaybookProfile[] {
  const isEcisStack = Boolean(ctx.deps.antd && ctx.deps['styled-components']);
  return isEcisStack ? ['base', 'ecis-react'] : ['base'];
}

async function askProfiles(ctx: IProjectContext, io: IModuleIo): Promise<TPlaybookProfile[]> {
  const suggestedProfiles = getSuggestedProfiles(ctx);
  if (!io.isInteractive) return suggestedProfiles;

  const answer = await multiselect<TPlaybookProfile>({
    message: 'Which playbook profiles?',
    required: true,
    initialValues: suggestedProfiles,
    options: (Object.keys(PROFILE_LABELS) as TPlaybookProfile[]).map((profile) => ({
      value: profile,
      label: PROFILE_LABELS[profile],
    })),
  });
  if (isCancel(answer)) throw new Error('Cancelled');
  return answer;
}

function getProfileFiles(profile: TPlaybookProfile): IFileOp[] {
  const profileDir = path.join(getPackageDir(PLAYBOOK_PACKAGE), 'templates', profile);
  return listFilesRecursive(profileDir).map((sourcePath) => {
    const relativePath = path.relative(profileDir, sourcePath).split(path.sep).join('/');
    const isSettings = relativePath === 'settings.json';
    return {
      kind: isSettings ? ('json' as const) : ('text' as const),
      path: `.claude/${relativePath}`,
      content: fs.readFileSync(sourcePath, 'utf8'),
    };
  });
}

function getClaudeMd(ctx: IProjectContext, ruleFiles: string[]) {
  const projectName = ctx.pkg.name ?? path.basename(ctx.cwd);
  const imports = ruleFiles.map((rulePath) => `@${rulePath}`).join('\n');
  return `# ${projectName}\n\n## Commands\n\`\`\`\nnpm run dev\nnpm run lint:fix\nnpm run type-check\n\`\`\`\n\n## Rules\n${imports}\n\n## Project rules\nProject-only rules go to \`.claude/rules/local/\` — the toolkit never writes there.\n`;
}

export default defineModule<TPlaybookProfile[]>({
  tier: 'core',
  id: 'claude-playbook',
  label: 'Claude playbook',
  hint: '.claude/ rules, skills, agents, settings.json',
  detect(ctx) {
    if (isFile(path.join(ctx.cwd, MARKER_FILE))) return 'installed';
    return isDirectory(path.join(ctx.cwd, '.claude')) ? 'partial' : 'missing';
  },
  ask: askProfiles,
  plan(ctx, profiles) {
    const plan = emptyPlan();
    const profileFiles = profiles.flatMap(getProfileFiles);
    const ruleFiles = profileFiles
      .map((op) => op.path)
      .filter((filePath) => filePath.startsWith('.claude/rules/'));
    const marker = { version: getPackageVersion(PLAYBOOK_PACKAGE), profiles };

    plan.files.push(
      ...profileFiles,
      { path: MARKER_FILE, kind: 'text', content: toJsonText(marker), isManaged: true },
      {
        path: 'CLAUDE.md',
        kind: 'text',
        content: getClaudeMd(ctx, ruleFiles),
        onlyIfMissing: true,
      },
    );
    if (isFile(path.join(ctx.cwd, 'CLAUDE.md'))) {
      plan.notes.push(
        'CLAUDE.md kept as is: check that it imports the .claude/rules files (@.claude/rules/...).',
      );
    }
    return plan;
  },
});
