import type { IModulePlan, INaicModule, IRegisteredModule } from './types.js';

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

export function defineModule<TAnswer>(naicModule: INaicModule<TAnswer>): IRegisteredModule {
  const { ask, plan, ...meta } = naicModule;
  return {
    ...meta,
    async resolve(ctx, io) {
      const answer = ask ? await ask(ctx, io) : (undefined as TAnswer);
      return plan(ctx, answer);
    },
  };
}
