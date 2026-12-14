import lint from './lint.js';
import teamLibs from './teamLibs.js';
import commitSheriff from './commitSheriff.js';

import type { IRegisteredModule } from '../core/types.js';

export const MODULES: IRegisteredModule[] = [commitSheriff, lint, teamLibs];
