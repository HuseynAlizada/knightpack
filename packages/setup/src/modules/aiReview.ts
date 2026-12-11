import fs from 'node:fs';
import path from 'node:path';

import { readText } from '../core/fsUtils.js';
import { getPackageDir } from '../core/templates.js';
import { defineModule, emptyPlan } from '../core/defineModule.js';

const JOB_MARKER = 'naic-ai-review:';
const CI_FILE = '.gitlab-ci.yml';

function getJobBlock() {
  return fs.readFileSync(
    path.join(getPackageDir('@naic/ci-review'), 'templates', 'gitlab-ci.job.yml'),
    'utf8',
  );
}

export default defineModule<undefined>({
  tier: 'optional',
  id: 'ai-review',
  label: 'AI review CI',
  hint: 'GitLab merge request review job (Claude Code)',
  detect(ctx) {
    const ciText = readText(path.join(ctx.cwd, CI_FILE));
    return ciText?.includes(JOB_MARKER) ? 'installed' : 'missing';
  },
  plan(ctx) {
    const plan = emptyPlan();
    plan.files.push({
      path: CI_FILE,
      kind: 'append',
      marker: JOB_MARKER,
      content: getJobBlock().replace(/^\n/, ''),
    });
    plan.notes.push(
      'Add masked CI/CD variables: ANTHROPIC_API_KEY and GITLAB_REVIEW_TOKEN (api scope). Optional: CLAUDE_REVIEW_MODEL.',
    );
    if (readText(path.join(ctx.cwd, CI_FILE))?.includes('include:')) {
      plan.notes.push(
        'The job runs in stage .pre of merge request pipelines; check it fits the included shared pipeline.',
      );
    }
    return plan;
  },
});
