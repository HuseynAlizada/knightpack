import { isCancel, multiselect } from '@clack/prompts';

import { defineModule, emptyPlan } from '../core/defineModule.js';

import type { TFramework, IProjectContext } from '../core/types.js';

type TLibKind = 'dependency' | 'eslint-plugin';

type TRendering = 'csr' | 'ssr' | 'both';

interface ITeamLib {
  name: string;
  hint: string;
  kind: TLibKind;
  rendering: TRendering;
  version: string;
  requires: string | null;
  note?: string;
  configImport?: string;
  recommendedFor?: TFramework;
}

interface ITeamLibsAnswer {
  libNames: string[];
}

const ESLINT_RANGE = '^9.0.0';
const ESLINT_CONFIG_PATH = 'eslint.config.naic.mjs';

const TEAM_LIBS: ITeamLib[] = [
  {
    name: 'servios',
    rendering: 'csr',
    kind: 'dependency',
    version: '^1.0.23',
    requires: 'react',
    hint: 'API client, providers, caching (hesenv07, hhasanli)',
  },
  {
    name: 'everyday-helper',
    rendering: 'both',
    kind: 'dependency',
    version: '^1.6.1',
    requires: 'react',
    hint: 'React hooks and helpers (hhasanli, hesenv07)',
  },
  {
    name: 'tanstack-cacher',
    rendering: 'both',
    kind: 'dependency',
    version: '^1.7.0',
    requires: '@tanstack/react-query',
    hint: 'TanStack Query cache helpers (hhasanli, sahira23)',
  },
  {
    name: 'proxy-bridge',
    rendering: 'ssr',
    kind: 'dependency',
    version: '^1.1.0',
    requires: 'next',
    recommendedFor: 'next',
    hint: 'Next.js token proxy with httpOnly cookies (Samir Mirzəliyev)',
  },
  {
    name: 'syncraft',
    rendering: 'csr',
    kind: 'dependency',
    version: '^0.1.2',
    requires: 'react',
    hint: 'state synced across tabs and time (hesenv07)',
  },
  {
    name: 'proofix',
    rendering: 'both',
    kind: 'dependency',
    version: '^0.1.2',
    requires: 'zod',
    hint: 'Zod validators: names, passwords, IBAN, IP (hesenv07)',
  },
  {
    name: 'mhlang',
    rendering: 'both',
    kind: 'dependency',
    version: '^0.4.1',
    requires: 'react',
    hint: 'type-safe i18n for React and Next.js (mhmmdhsynv)',
    note: 'mhlang: run `npx mhlang init` to scaffold the i18n setup.',
  },
  {
    name: 'eslint-plugin-sort-by-length',
    rendering: 'both',
    kind: 'eslint-plugin',
    version: '^0.1.0',
    requires: null,
    configImport: 'sortByLength',
    hint: 'sort imports, props, fields by length (Tamerlan Pirmammadov)',
  },
  {
    name: 'eslint-plugin-code-conventions',
    rendering: 'both',
    kind: 'eslint-plugin',
    version: '^0.1.1',
    requires: null,
    configImport: 'codeConventions',
    hint: 'handler/boolean naming, type imports (Tamerlan Pirmammadov)',
  },
];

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
      hint: lib.hint,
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
      plan.notes.push(
        `Add the team ESLint rules to eslint.config.mjs:\n  import naicConventions from './${ESLINT_CONFIG_PATH}';\n  export default [...yourConfigs, ...naicConventions];`,
      );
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
