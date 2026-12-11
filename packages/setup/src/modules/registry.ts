import lint from './lint.js';
import mcp from './mcp.js';
import vitest from './vitest.js';
import aiReview from './aiReview.js';
import commitSheriff from './commitSheriff.js';
import claudePlaybook from './claudePlaybook.js';

import type { IRegisteredModule } from '../core/types.js';

export const MODULES: IRegisteredModule[] = [
  commitSheriff,
  lint,
  claudePlaybook,
  mcp,
  aiReview,
  vitest,
];
