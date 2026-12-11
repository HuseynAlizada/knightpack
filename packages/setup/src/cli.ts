#!/usr/bin/env node
import { cancel } from '@clack/prompts';

import { runSetup } from './run.js';
import { HELP_TEXT, parseCliArgs } from './args.js';

async function main() {
  const { cwd, isHelp, options } = parseCliArgs(process.argv.slice(2));
  if (isHelp) {
    console.log(HELP_TEXT);
    return;
  }
  await runSetup(cwd, options);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  if (message === 'Cancelled') {
    cancel('Setup cancelled. Nothing after this point was changed.');
    process.exit(130);
  }
  cancel(message);
  process.exit(1);
});
