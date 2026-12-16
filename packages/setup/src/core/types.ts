export type TModuleId = 'commit-sheriff' | 'lint' | 'team-libs';

export type TTier = 'core' | 'optional';

export type TDetectStatus = 'installed' | 'partial' | 'missing';

export type TFramework = 'next' | 'vite' | 'other';

export type TConflictChoice = 'skip' | 'overwrite' | 'merge';

export type TFileKind = 'json' | 'text' | 'append';

export type TFileResult =
  'created' | 'unchanged' | 'overwritten' | 'merged' | 'appended' | 'skipped' | 'kept' | 'conflict';

export type TJsonValue = string | number | boolean | null | TJsonValue[] | IJsonObject;

export interface IJsonObject {
  [key: string]: TJsonValue;
}

export interface IPackageJson {
  name?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  [key: string]: unknown;
}

export interface ISheriffConfig {
  project: string;
  modules: string[];
  useModules: boolean;
}

export interface IProjectContext {
  cwd: string;
  pkg: IPackageJson;
  isGitRepo: boolean;
  isGitRoot: boolean;
  framework: TFramework;
  deps: Record<string, string>;
  gitRoot: string | null;
  sheriff: ISheriffConfig | null;
}

export interface ISetupOptions {
  yes: boolean;
  dryRun: boolean;
  install: boolean;
  project: string | null;
  modules: string[] | null;
  only: TModuleId[] | null;
  onConflict: TConflictChoice | null;
}

export interface IFileOp {
  path: string;
  kind: TFileKind;
  content: string;
  mode?: number;
  marker?: string;
  onlyIfMissing?: boolean;
  isManaged?: boolean;
}

export interface ICommand {
  label: string;
  command: string;
  args: string[];
}

export interface IPostStep {
  label: string;
  manualNote: string;
  run: (cwd: string) => string | null;
}

export interface IModulePlan {
  notes: string[];
  postSteps: IPostStep[];
  files: IFileOp[];
  backups: string[];
  commands: ICommand[];
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  overrides: Record<string, Record<string, string>>;
  versionChanges: Record<string, string>;
}

export interface IModuleIo {
  options: ISetupOptions;
  isInteractive: boolean;
}

export interface INaicModule<TAnswer> {
  id: TModuleId;
  tier: TTier;
  hint: string | ((ctx: IProjectContext) => string);
  label: string;
  detect: (ctx: IProjectContext) => TDetectStatus;
  ask?: (ctx: IProjectContext, io: IModuleIo) => Promise<TAnswer>;
  plan: (ctx: IProjectContext, answer: TAnswer) => IModulePlan;
}

export interface IRegisteredModule {
  id: TModuleId;
  tier: TTier;
  hint: string | ((ctx: IProjectContext) => string);
  label: string;
  detect: (ctx: IProjectContext) => TDetectStatus;
  resolve: (ctx: IProjectContext, io: IModuleIo) => Promise<IModulePlan>;
}
