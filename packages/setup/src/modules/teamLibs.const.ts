import type { TFramework } from '../core/types.js';

export type TLibKind = 'dependency' | 'eslint-plugin';

export type TRendering = 'csr' | 'ssr' | 'both';

export interface ITeamLib {
  name: string;
  hint: string;
  author: string;
  kind: TLibKind;
  rendering: TRendering;
  version: string;
  requires: string | null;
  note?: string;
  configImport?: string;
  recommendedFor?: TFramework;
}

export const TEAM_LIBS: ITeamLib[] = [
  {
    name: 'servios',
    rendering: 'csr',
    kind: 'dependency',
    version: '^1.0.23',
    requires: 'react',
    hint: 'API client, providers, caching',
    author: 'hesenv07, hhasanli',
  },
  {
    name: 'everyday-helper',
    rendering: 'both',
    kind: 'dependency',
    version: '^1.6.1',
    requires: 'react',
    hint: 'React hooks and helpers',
    author: 'hhasanli, hesenv07',
  },
  {
    name: 'tanstack-cacher',
    rendering: 'both',
    kind: 'dependency',
    version: '^1.7.0',
    requires: '@tanstack/react-query',
    hint: 'TanStack Query cache helpers',
    author: 'hhasanli, sahira23',
  },
  {
    name: 'proxy-bridge',
    rendering: 'ssr',
    kind: 'dependency',
    version: '^1.1.0',
    requires: 'next',
    recommendedFor: 'next',
    hint: 'Next.js token proxy with httpOnly cookies',
    author: 'themirzaliyev',
  },
  {
    name: 'syncraft',
    rendering: 'csr',
    kind: 'dependency',
    version: '^0.1.2',
    requires: 'react',
    hint: 'state synced across tabs and time',
    author: 'hesenv07',
  },
  {
    name: 'proofix',
    rendering: 'both',
    kind: 'dependency',
    version: '^0.1.2',
    requires: 'zod',
    hint: 'Zod validators: names, passwords, IBAN, IP',
    author: 'hesenv07',
  },
  {
    name: 'mhlang',
    rendering: 'both',
    kind: 'dependency',
    version: '^0.4.1',
    requires: 'react',
    hint: 'type-safe i18n for React and Next.js',
    author: 'mhmmdhsynv',
    note: 'mhlang: run `npx mhlang init` to scaffold the i18n setup.',
  },
  {
    name: 'eslint-plugin-sort-by-length',
    rendering: 'both',
    kind: 'eslint-plugin',
    version: '^0.1.0',
    requires: null,
    configImport: 'sortByLength',
    hint: 'sort imports, props, fields by length',
    author: 'tamerlan93',
  },
  {
    name: 'eslint-plugin-code-conventions',
    rendering: 'both',
    kind: 'eslint-plugin',
    version: '^0.1.1',
    requires: null,
    configImport: 'codeConventions',
    hint: 'handler/boolean naming, type imports',
    author: 'tamerlan93',
  },
];
