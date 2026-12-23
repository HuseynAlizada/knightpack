import type { IModulePlan, IToolkitModule, IRegisteredModule } from './types.js';

export function emptyPlan(): IModulePlan {
  return {
    notes: [],
    postSteps: [],
    files: [],
    backups: [],
    commands: [],
    scripts: {},
    dependencies: {},
    devDependencies: {},
    overrides: {},
    versionChanges: {},
  };
}

export function defineModule<TAnswer>(toolkitModule: IToolkitModule<TAnswer>): IRegisteredModule {
  const { ask, plan, ...meta } = toolkitModule;
  return {
    ...meta,
    async resolve(ctx, io) {
      const answer = ask ? await ask(ctx, io) : (undefined as TAnswer);
      return plan(ctx, answer);
    },
  };
}
