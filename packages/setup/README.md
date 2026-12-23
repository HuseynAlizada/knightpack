# knightkit

**One command that sets up a JavaScript or TypeScript project with git hooks, linting and a set of ready-made packages.**

```bash
npx knightkit
```

knightkit looks at your project, asks a few questions and installs what fits: branch and commit checks, ESLint and Prettier, and optional libraries for React and Next.js. It backs up config files before replacing them, and `--dry-run` shows every change without writing anything.

- [Quick start](#quick-start)
- [What it sets up](#what-it-sets-up)
- [Branch and commit format](#branch-and-commit-format)
- [How a run works](#how-a-run-works)
- [Options](#options)
- [Examples](#examples)
- [What changes in your project](#what-changes-in-your-project)
- [Troubleshooting](#troubleshooting)

## Requirements

- Node.js 20 or newer
- npm (knightkit runs `npm install`; pnpm and Yarn are not supported)
- A project with a `package.json`
- A git repository, for the commit hooks to run

## Quick start

Commit your current work first, so you can review the changes with `git diff`. Then, in the folder that holds your `package.json`:

```bash
# 1. See what would change. Nothing is written.
npx knightkit --dry-run

# 2. Run the setup.
npx knightkit
```

You do not need to install knightkit or add it to your dependencies.

## What it sets up

The setup has three parts. The first two are always included unless you use `--only`.

| Part | Included | What you get |
|---|---|---|
| `commit-sheriff` | Always | Husky hooks that check branch names and commit messages |
| `lint` | Always | ESLint, Prettier and lint-staged with a shared preset |
| `team-libs` | Optional | Libraries and ESLint plugins you pick from a list |

### Packages

knightkit only offers the packages that fit your project. A project with `next` counts as SSR, and every other project counts as CSR.

| Package | What it does | Rendering | Needs |
|---|---|---|---|
| [`commit-sheriff`](https://www.npmjs.com/package/commit-sheriff) | Branch and commit checks, ESLint and Prettier preset | Any | – |
| [`servios`](https://www.npmjs.com/package/servios) | API client, providers and caching | CSR | `react` |
| [`everyday-helper`](https://www.npmjs.com/package/everyday-helper) | React hooks and helpers | CSR, SSR | `react` |
| [`tanstack-cacher`](https://www.npmjs.com/package/tanstack-cacher) | TanStack Query cache helpers | CSR, SSR | `@tanstack/react-query` |
| [`proxy-bridge`](https://www.npmjs.com/package/proxy-bridge) | Next.js token proxy with httpOnly cookies | SSR | `next` |
| [`syncraft`](https://www.npmjs.com/package/syncraft) | State synced across browser tabs | CSR | `react` |
| [`proofix`](https://www.npmjs.com/package/proofix) | Zod validators for names, passwords, IBAN and IP | CSR, SSR | `zod` |
| [`mhlang`](https://www.npmjs.com/package/mhlang) | Type-safe i18n for React and Next.js | CSR, SSR | `react` |
| [`eslint-plugin-sort-by-length`](https://www.npmjs.com/package/eslint-plugin-sort-by-length) | Sorts imports, props and fields by length | Any | – |
| [`eslint-plugin-code-conventions`](https://www.npmjs.com/package/eslint-plugin-code-conventions) | Rules for handler and boolean names and type imports | Any | – |

## Branch and commit format

After the `commit-sheriff` part is set up, the hooks check every commit. With the project key `SHOP`:

| | Without modules | With modules |
|---|---|---|
| Branch | `feature/SHOP-42-add-cart` | `feature/CART-SHOP-42-add-cart` |
| Commit | `(SHOP-42) feat(cart): add quantity field` | `(SHOP-42) [CART] feat(cart): add quantity field` |

- **Branch types:** `feature`, `bugfix`, `hotfix`, `improvement`, `refactor`, `release`, `chore`, `docs`, `test`, `spike`
- **Commit types:** `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `ci`, `build`, `revert`

The scope in parentheses is optional. Direct commits to branches such as `main` are blocked, because the name does not match the format. You can change the project key, modules and types in `.commitsheriffrc.json`.

The pre-commit hook also runs your `type-check` script, lint-staged and related Vitest tests, if the project has them.

## How a run works

1. **Scan.** knightkit reads your `package.json` and shows each part as installed, partial or missing.
2. **Ask.** You choose the optional parts, enter your Jira project key and pick packages.
3. **Resolve conflicts.** If a file already exists with different content, you choose what happens:
   - **skip** keeps your file
   - **overwrite** replaces it and keeps a backup
   - **merge** keeps your values and adds the missing keys (JSON files only)
4. **Install.** It updates `package.json`, runs `npm install` and finishes the ESLint and Prettier wiring.
5. **Report.** It lists the changed files and anything left for you to do under "Next steps".

## Options

| Option | What it does |
|---|---|
| `--dry-run` | Shows what would change and writes nothing |
| `-y`, `--yes` | Asks nothing. Sets up the core parts, plus `team-libs` if the project already uses one of its packages |
| `--only=a,b` | Runs only these parts: `commit-sheriff`, `lint`, `team-libs` |
| `--project=KEY` | Jira project key, such as `SHOP`. Letters and digits, starting with a letter |
| `--modules=A,B` | Module names for branches and commits. Also turns module tags on |
| `--on-conflict=MODE` | `skip`, `overwrite` or `merge` for existing files. With `--yes` the default is `skip` |
| `--no-install` | Updates the files but runs no commands. It lists them for you instead |
| `--cwd=DIR` | Runs in another folder |
| `-h`, `--help` | Shows the help text |

With `--yes`, the `commit-sheriff` part needs `--project`, unless the project already has a key in `.commitsheriffrc.json`. Without a key, the run stops before it changes anything.

## Examples

```bash
# Only the git hooks, with no questions
npx knightkit --yes --only=commit-sheriff --project=SHOP

# Git hooks with module tags
npx knightkit --yes --only=commit-sheriff --project=SHOP --modules=CART,AUTH

# Replace an existing ESLint and Prettier setup (backups are kept)
npx knightkit --yes --only=lint --on-conflict=overwrite

# Pick packages from the list
npx knightkit --only=team-libs

# Set up a project in another folder
npx knightkit --cwd=../my-app
```

## What changes in your project

| Part | Files | `package.json` |
|---|---|---|
| `commit-sheriff` | `.husky/pre-commit`, `.husky/commit-msg`, `.commitsheriffrc.json` | `husky`, `commit-sheriff`, `prepare` script |
| `lint` | `eslint.config.mjs`, `eslint.config.commit-sheriff.mjs`, `.prettierrc.cjs` | ESLint and Prettier packages, lint-staged, `lint`, `lint:fix` and `format` scripts |
| `team-libs` | `eslint.config.knightkit.mjs`, if you pick an ESLint plugin | The packages you pick |

**Your existing setup**

- Scripts you already have are kept.
- Packages you already have keep their versions, with two exceptions. When the `lint` part runs, ESLint 10 moves to `^9` and TypeScript 7 moves to `~6.0`, because the shared preset does not support the newer versions yet.
- When the `lint` part runs, it removes `eslint.config.js` and other Prettier config files, because the tools would read them before the new ones. Copy any rule you still need from the backup.

**Backups**

Config files are copied to `.knightkit-backup/<date>/` before they are replaced, merged or removed. The folder is added to `.gitignore`. There is no automatic undo: to go back, copy the files from the backup or use git.

## Troubleshooting

**"commit-sheriff needs a Jira project key"**
Add `--project=KEY`, or run without `--yes` to be asked for it.

**"commit-sheriff skipped"**
You are in a subfolder of a git repository, such as a monorepo package. Git runs hooks from the repository root, so run the command shown under "Next steps" for that folder.

**A package is missing from the list**
It does not fit your project. See the "Rendering" and "Needs" columns in [Packages](#packages).

**ESLint and Prettier were left as they are**
Your project already has a config, and `--yes` does not replace it. Add `--on-conflict=overwrite`, or run without `--yes` and choose to replace it.

**The ESLint plugins were not added to my config**
knightkit edits only `eslint.config.js` and `eslint.config.mjs` files that export a config with `export default`. For any other config, it shows the lines to add under "Next steps".

**`npm install` failed**
The files are already written at this point. Fix the npm error, then run the remaining commands listed in the output.

## License

UNLICENSED. The package is public to install, but no open source license is granted.
