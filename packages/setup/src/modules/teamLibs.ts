import path from 'node:path';
import { writeFileSync } from 'node:fs';

import { isCancel, multiselect } from '@clack/prompts';

import { isFile, readText } from '../core/fsUtils.js';
import {
  FLAT_CONFIG_FILES,
  extendEslintExport,
  isEditableFlatConfig,
} from '../core/eslintConfig.js';

import { defineModule, emptyPlan } from '../core/defineModule.js';

import { TEAM_LIBS } from './teamLibs.const.js';

import type { IProjectContext } from '../core/types.js';
import type { ITeamLib, TRendering } from './teamLibs.const.js';

interface ITeamLibsAnswer {
  libNames: string[];
}

const ESLINT_RANGE = '^9.0.0';
const ESLINT_CONFIG_PATH = 'eslint.config.knightkit.mjs';
const TEAM_CONFIG_NAME = 'teamConventions';
const TEAM_CONFIG_IMPORT = `import ${TEAM_CONFIG_NAME} from './${ESLINT_CONFIG_PATH}';`;

const RENDERING_LABELS: Record<TRendering, string> = {
  csr: 'CSR',
  ssr: 'SSR',
  both: 'CSR+SSR',
};

function getProjectRendering(ctx: IProjectContext): TRendering {
  return ctx.framework === 'next' ? 'ssr' : 'csr';
}

function isRenderingMatch(ctx: IProjectContext, lib: ITeamLib) {
  return lib.rendering === 'both' || lib.rendering === getProjectRendering(ctx);
}

function hasRequiredDependency(ctx: IProjectContext, lib: ITeamLib) {
  return lib.requires === null || lib.requires in ctx.deps;
}

function getApplicableLibs(ctx: IProjectContext) {
  return TEAM_LIBS.filter((lib) => isRenderingMatch(ctx, lib) && hasRequiredDependency(ctx, lib));
}

function getOptionLabel(lib: ITeamLib) {
  return `${lib.name} [${RENDERING_LABELS[lib.rendering]}]`;
}

function wireTeamEslintConfig(cwd: string) {
  const entryName = FLAT_CONFIG_FILES.find((fileName) => isFile(path.join(cwd, fileName)));
  if (!entryName) {
    writeFileSync(
      path.join(cwd, 'eslint.config.mjs'),
      `${TEAM_CONFIG_IMPORT}\n\nexport default [...${TEAM_CONFIG_NAME}];\n`,
    );
    return `eslint.config.mjs created with the rules from ${ESLINT_CONFIG_PATH}`;
  }
  const entryPath = path.join(cwd, entryName);
  const entryText = readText(entryPath) ?? '';
  if (entryText.includes(ESLINT_CONFIG_PATH)) return null;
  if (!isEditableFlatConfig(entryName)) {
    throw new Error(`ESLint reads ${entryName}, which the toolkit does not edit`);
  }
  writeFileSync(
    entryPath,
    extendEslintExport({
      entryText,
      entryName,
      configName: 'projectConfig',
      importLine: TEAM_CONFIG_IMPORT,
      extraEntries: [`...${TEAM_CONFIG_NAME}`],
    }),
  );
  return `${ESLINT_CONFIG_PATH} added to ${entryName}`;
}

function getUnwiredEntryFiles(cwd: string) {
  return FLAT_CONFIG_FILES.filter((fileName) => {
    const entryText = readText(path.join(cwd, fileName));
    return entryText !== null && !entryText.includes(ESLINT_CONFIG_PATH);
  });
}

function getEslintConfigText(plugins: ITeamLib[]) {
  const imports = plugins.map((lib) => `import ${lib.configImport} from '${lib.name}';`);
  const configs = plugins.map((lib) => `  ${lib.configImport}.configs['flat/recommended'],`);
  return `${imports.join('\n')}\n\nexport default [\n${configs.join('\n')}\n];\n`;
}

function getDefaultNames(ctx: IProjectContext, applicableLibs: ITeamLib[]) {
  return applicableLibs
    .filter(
      (lib) =>
        lib.kind === 'eslint-plugin' ||
        lib.name in ctx.deps ||
        lib.recommendedFor === ctx.framework,
    )
    .map((lib) => lib.name);
}

async function askTeamLibs(ctx: IProjectContext, io: { isInteractive: boolean }) {
  const applicableLibs = getApplicableLibs(ctx);
  const allNames = applicableLibs.map((lib) => lib.name);
  if (!allNames.length) return { libNames: [] };
  if (!io.isInteractive) return { libNames: getDefaultNames(ctx, applicableLibs) };

  const libNames = await multiselect<string>({
    message: 'Which team packages?',
    required: false,
    initialValues: getDefaultNames(ctx, applicableLibs),
    options: applicableLibs.map((lib) => ({
      value: lib.name,
      label: getOptionLabel(lib),
      hint: `${lib.hint} · ${lib.author}`,
    })),
  });
  if (isCancel(libNames)) throw new Error('Cancelled');
  return { libNames };
}

export default defineModule<ITeamLibsAnswer>({
  tier: 'optional',
  id: 'team-libs',
  label: 'Team packages',
  hint: (ctx) =>
    getApplicableLibs(ctx)
      .map((lib) => lib.name)
      .join(', '),
  detect(ctx) {
    const applicableLibs = getApplicableLibs(ctx);
    const presentCount = applicableLibs.filter((lib) => lib.name in ctx.deps).length;
    if (presentCount === 0) return 'missing';
    return presentCount === applicableLibs.length ? 'installed' : 'partial';
  },
  ask: askTeamLibs,
  plan(ctx, answer) {
    const plan = emptyPlan();
    const chosenLibs = getApplicableLibs(ctx).filter((lib) => answer.libNames.includes(lib.name));
    for (const lib of chosenLibs) {
      const target = lib.kind === 'dependency' ? plan.dependencies : plan.devDependencies;
      target[lib.name] = lib.version;
    }

    for (const lib of chosenLibs) if (lib.note) plan.notes.push(lib.note);

    const plugins = chosenLibs.filter((lib) => lib.kind === 'eslint-plugin');
    if (plugins.length) {
      plan.files.push({
        path: ESLINT_CONFIG_PATH,
        kind: 'text',
        content: getEslintConfigText(plugins),
      });
      if (!('eslint' in ctx.deps)) plan.devDependencies.eslint = ESLINT_RANGE;
      for (const lib of plugins) plan.overrides[lib.name] = { eslint: '$eslint' };
      plan.backups.push(...getUnwiredEntryFiles(ctx.cwd));
      plan.postSteps.push({
        label: `add ${ESLINT_CONFIG_PATH} to the ESLint config`,
        manualNote: `Add the team ESLint rules to your ESLint flat config (the first of ${FLAT_CONFIG_FILES.join(', ')}):\n  ${TEAM_CONFIG_IMPORT}\n  export default [...yourConfigs, ...${TEAM_CONFIG_NAME}];`,
        run: wireTeamEslintConfig,
      });
    }

    const otherRenderingLibs = TEAM_LIBS.filter((lib) => !isRenderingMatch(ctx, lib));
    if (otherRenderingLibs.length) {
      const projectLabel = RENDERING_LABELS[getProjectRendering(ctx)];
      plan.notes.push(
        `Not offered (not for this ${projectLabel} project): ${otherRenderingLibs
          .map((lib) => `${lib.name} [${RENDERING_LABELS[lib.rendering]}]`)
          .join(', ')}.`,
      );
    }

    const missingDependencyLibs = TEAM_LIBS.filter(
      (lib) => isRenderingMatch(ctx, lib) && !hasRequiredDependency(ctx, lib),
    );
    if (missingDependencyLibs.length) {
      plan.notes.push(
        `Not offered (project has no matching dependency): ${missingDependencyLibs
          .map((lib) => `${lib.name} needs ${lib.requires}`)
          .join(', ')}.`,
      );
    }
    return plan;
  },
});
