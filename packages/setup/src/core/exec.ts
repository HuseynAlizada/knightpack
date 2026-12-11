import { spawnSync } from 'node:child_process';

import type { ICommand } from './types.js';

export function runCommand(cwd: string, command: ICommand) {
  const commandResult = spawnSync(command.command, command.args, {
    cwd,
    stdio: 'inherit',
    shell: false,
  });
  return commandResult.status === 0;
}

export function formatCommand(command: ICommand) {
  return [command.command, ...command.args].join(' ');
}
