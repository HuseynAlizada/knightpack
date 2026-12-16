# naic-toolkit — handoff

Bu fayl başqa söhbətdə və ya başqa Claude sessiyasında işi davam etdirmək üçündür. Burada vəziyyət, verilmiş qərarlar və açıq qalan işlər yazılıb. Toolkit-in istifadə qaydası `README.md`-dədir.

## Nədir

`npx @naic/setup` (bin adı: `naic-setup`) komandanın **öz yazdığı** npm paketlərini istənilən frontend proyektinə qurur.

- Yer: `~/Documents/NAIC/naic-toolkit`
- npm workspaces, TypeScript (NodeNext), `@clack/prompts` 1.9, `acorn` 8 (ESLint config-ini oxumaq üçün)
- Paket meneceri: npm
- Remote yoxdur, heç nə push və ya publish edilməyib.

## Əhatə (istifadəçi bunu dəqiqləşdirib)

Toolkit-də **yalnız** bu paketlər olmalıdır:

commit-sheriff, eslint-plugin-code-conventions, eslint-plugin-sort-by-length, everyday-helper, mhlang, proofix, proxy-bridge, servios, syncraft, tanstack-cacher

`@frontend/ui-kit` daxil deyil. Öz təşəbbüsünlə yeni hissə əlavə etmə.

## Qaydalar

- **Real proyektləri dəyişmə.** Sınaq yalnız müvəqqəti test proyektində aparılır (scratchpad və ya istifadəçinin `~/Documents/test` qovluğu).
- **Commit yalnız istifadəçi razılıq verəndən sonra**, `main`-də deyil, ayrıca branch-da.
- İstifadəçi ilə Azərbaycan dilində danış.
- Hər dəyişiklikdən sonra `npm run type-check` və `npm run build`, sonra dry run ilə yoxla.
- Formatlama: `npx prettier@3 --write packages/setup/src`.
- Fayl başına ~250 sətir limiti var. Sabitlər `[Name].const.ts`-ə köçürülür (`teamLibs.const.ts`, `lint.const.ts`).

## Struktur

```
packages/setup/src/
├── cli.ts, args.ts, run.ts, report.ts
├── core/      context (framework: next|vite|other, git kökü), packageJson, files, merge, exec, types,
│              defineModule, templates, fsUtils,
│              eslintConfig (acorn ilə export default-u genişləndirir, FLAT_CONFIG_FILES),
│              sheriffKeys (Jira key və modul adı validasiyası)
└── modules/
    ├── registry.ts                  MODULES = [commitSheriff, lint, teamLibs]
    ├── commitSheriff.ts             CORE — branch/commit hook-ları
    ├── lint.ts + lint.const.ts      CORE — ESLint + Prettier preset (commit-sheriff add-eslint)
    └── teamLibs.ts + teamLibs.const.ts   OPTIONAL — komanda paketləri (TEAM_LIBS .const-dadır)
.claude-plugin/, commands/setup.md   Claude Code plugin (/naic:setup)
```

Flag-lar: `--yes`, `--only=commit-sheriff,lint,team-libs`, `--project=KEY`, `--modules=A,B`, `--on-conflict=skip|overwrite|merge`, `--dry-run`, `--no-install`, `--cwd=DIR`, `-h`.

**Post-step-lər** (`IModulePlan.postSteps`): `npm install` və bütün komandalar (`add-eslint`) uğurlu olandan sonra işləyir. Xəta atan addımın `manualNote`-u "Next steps"-ə düşür. `--dry-run`-da "Would run" siyahısında göstərilir.

Sınaq üçün tam qeyri-interaktiv komanda:
```bash
naic-setup --yes --only=commit-sheriff,lint,team-libs --project=ECIS --modules=PRO --on-conflict=overwrite
```

## Hissələr və vacib məntiq

### commit-sheriff (CORE)
- Jira key və modul adları `sheriffKeys.ts` ilə yoxlanılır: `/^[A-Z][A-Z0-9]*$/`. Həm flag, həm interaktiv sual üçün eynidir.
- Sualsız rejimdə key nə flag-da, nə `.commitsheriffrc.json`-da varsa, quraşdırma heç nə yazmadan dayanır. `--dry-run` dayanmır, `PROJ` və qeyd göstərir. Səbəb: hook-lar `PROJ` ilə bütün commit-ləri rədd edir.
- Git kökü `git rev-parse --show-toplevel` ilə tapılır (worktree-də də işləyir). Proyekt kökdə deyilsə (monorepo alt paketi), hissə atlanır və kök üçün əmr göstərilir: hook-lar `.commitsheriffrc.json`-u reponun kökündə axtarır.

### lint (CORE)
- ESLint 10 → `^9`, TypeScript 7 → `~6.0` endirilir (`versionChanges`). Səbəb: preset-in plugin-ləri yeni versiyalarda işləmir.
- `overrides['@vitest/eslint-plugin'] = { typescript: '$typescript' }`.
- Post-step-lər: `.prettierrc.js` → `.prettierrc.cjs`; `.prettierrc.cjs`-dən əvvəl oxunan digər Prettier config-ləri silinir; `eslint.config.mjs`-ə `projectService: true` və ignore-lar əlavə olunur; `eslint.config.js` silinir. Silinən hər fayl backup-dadır.
- `package.json`-da `"prettier"` açarı varsa, yalnız qeyd göstərilir.
- `eslint.config.cjs/.ts/.mts/.cts` silinmir, onlar üçün "artıq işləmir" qeydi göstərilir.

### team-libs (OPTIONAL)
- `rendering`: `next` varsa SSR, yoxdursa CSR. `requires` şərti ödənmirsə, paket təklif olunmur.
- Default seçim: ESLint plugin-ləri, proyektdə artıq olan paketlər və Next-də proxy-bridge.
- ESLint plugin-ləri üçün `eslint.config.naic.mjs` yaradılır. Post-step onu ESLint-in oxuduğu ilk flat config-ə qoşur (`FLAT_CONFIG_FILES` sırası). Yalnız `.js`/`.mjs` dəyişdirilir. `.cjs`/`.ts` olanda və ya `export default` massiv deyilsə, əl addımı göstərilir. Heç bir config yoxdursa, `eslint.config.mjs` yaradılır.

### Ümumi
- `exec.ts` Windows-da komandaları shell ilə işə salır (`npm.cmd`, `npx.cmd`). Windows-da sınanmayıb.
- `package.json`-a yalnız çatışmayan paketlər, script-lər və overrides əlavə olunur. İstisna: `versionChanges`.

## commit-sheriff 3.0.1-in bilinən problemləri (upstream)

Siyahı README-dəki "Məlum problemlər" bölməsi ilə eynidir (8 bənd). Toolkit 4-cüdən başqa hamısını öz tərəfində həll edir. 4-cü (hələ commit-i olmayan branch yoxlanmır) açıqdır. İstifadəçinin qərarı: commit-sheriff hələlik dəyişdirilmir, çünki npm hesabına giriş yoxdur və yeni versiya publish edilə bilmir.

## Lokal test (npm-siz)

```bash
cd ~/Documents/NAIC/naic-toolkit && npm run build && cd packages/setup && npm link
```
```bash
cd ~/Documents/test && naic-setup --dry-run
```

Link bir dəfə qurulur. Bundan sonra yalnız `npm run build` kifayətdir.

Avtomatik interaktiv test üçün `expect` istifadə et. Terminal enini mütləq təyin et:
```
expect -c 'set stty_init "columns 140 rows 50"; spawn node .../dist/cli.js --dry-run --only=team-libs; ...'
```

## Açıq qalan işlər

- **npm:** `@naic` scope-unu qeydiyyata salmaq (yoxsa `npx -y @naic/setup` dependency confusion riskidir), registry və publish hüququ. `publishConfig.access` = `restricted`, `prepack` build edir.
- **GitLab remote və push:** URL lazımdır.
- **commit-sheriff upstream düzəlişləri:** npm hesabına giriş bərpa olunandan sonra. Düzələndən sonra `lint.ts`-dəki workaround-ların çoxu silinə bilər.
- **Versiya endirmələri:** ESLint 9 və TypeScript 6 müvəqqəti həldir və `--yes`-də səssiz edilir.
- **Rollback yoxdur:** `npm install` uğursuz olsa, proyekt yarımçıq qalır, bərpa backup-dan əllə edilir.
- **Avtomatik testlər yoxdur.** Hər şey əllə, müvəqqəti proyektlərdə yoxlanılır.

## Yeni paket əlavə etmək

`packages/setup/src/modules/teamLibs.const.ts` faylındakı `TEAM_LIBS` siyahısına bir obyekt əlavə et: `name`, `kind`, `rendering`, `version`, `requires`, `hint`, `author`, lazım olsa `note`, `configImport`, `recommendedFor`. Sonra `README.md`-dəki "Paketlər" cədvəlini yenilə.
