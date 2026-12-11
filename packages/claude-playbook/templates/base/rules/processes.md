# Processes & test runs

## Running tests (process safety)

- Before starting any vitest run, check `pgrep -fl vitest`. Never start a new
  run while an old one is still alive.
- Always run tests with a worker cap and short output:
  `npx vitest run <path> --maxWorkers=2 --reporter=dot`
- Subagents must NOT run tests. When delegating, explicitly write
  "do not run tests" in the subagent's task.
- After each subagent finishes, the main agent runs tests only for that
  subagent's scope, one run at a time — never in parallel.
- Don't run tests manually right before committing — the husky pre-commit hook
  already runs `vitest related`.
- After any `pkill`, verify with `pgrep -fl <name>` that nothing is left.

## Dev server

- Don't start `npm run dev` / preview server unless asked.
- Stop the preview server when the task is done; verify with `lsof -i :<port>`.
