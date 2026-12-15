# naic-toolkit — handoff

Bu fayl başqa söhbətdə və ya başqa Claude sessiyasında işi davam etdirmək üçündür. Burada vəziyyət, verilmiş qərarlar və açıq qalan işlər yazılıb. Toolkit-in istifadə qaydası `README.md`-dədir.

## Nədir

`npx @naic/setup` (bin adı: `naic-setup`) komandanın **öz yazdığı** npm paketlərini istənilən frontend proyektinə qurur.

- Yer: `~/Documents/NAIC/naic-toolkit` (macOS-da `~/Documents/Naic` eyni qovluqdur)
- npm workspaces, TypeScript (NodeNext), `@clack/prompts` 1.9
- Paket meneceri: npm
- Remote yoxdur, heç nə push və ya publish edilməyib. Branch: `main`, working tree təmizdir.

## Əhatə (istifadəçi bunu dəqiqləşdirib)

Toolkit-də **yalnız** bu paketlər olmalıdır:

commit-sheriff, eslint-plugin-code-conventions, eslint-plugin-sort-by-length, everyday-helper, mhlang, proofix, proxy-bridge, servios, syncraft, tanstack-cacher

Əvvəlcə MCP, AI review, Vitest+MSW və Claude playbook hissələri də var idi. İstifadəçinin istəyi ilə hamısı silindi. `@frontend/ui-kit` daxil deyil. Öz təşəbbüsünlə yeni hissə əlavə etmə.

## Qaydalar

- **Real proyektləri dəyişmə.** Sınaq yalnız müvəqqəti test proyektində aparılır (scratchpad və ya istifadəçinin `~/Documents/test` qovluğu). Komandanı həmişə həmin qovluğa `cd` edərək eyni sətirdə işə sal.
- **Commit yalnız istifadəçi "Bəli, commit et" deyəndən sonra.**
- İstifadəçi ilə Azərbaycan dilində danış.
- Hər dəyişiklikdən sonra `npm run type-check` və `npm run build`, sonra dry run ilə yoxla.
- Formatter hook faylı yenidən yazanda Edit alətinin "modified since read" xətası çıxa bilər. Belə olanda Python ilə əvəzləmə et və `npx prettier@3 --write packages/setup/src` işə sal.

## Struktur

```
packages/setup/src/
├── cli.ts, args.ts, run.ts, report.ts
├── core/      context (framework: next|vite|other), packageJson, files, merge, exec, types, defineModule,
│              eslintConfig (extendEslintExport — eslint.config faylının export-unu genişləndirir)
└── modules/
    ├── registry.ts       MODULES = [commitSheriff, lint, teamLibs]
    ├── commitSheriff.ts  CORE — branch/commit hook-ları (commit-sheriff 3.0.1)
    ├── lint.ts           CORE — ESLint + Prettier preset (commit-sheriff add-eslint)
    ├── teamLibs.ts       OPTIONAL — komanda paketləri (məntiq)
    └── teamLibs.const.ts TEAM_LIBS siyahısı və tipləri
.claude-plugin/, commands/setup.md   Claude Code plugin (/setup)
```

Flag-lar: `--yes`, `--only=commit-sheriff,lint,team-libs`, `--project=KEY`, `--modules=A,B`, `--on-conflict=skip|overwrite|merge`, `--dry-run`, `--no-install`, `--cwd=DIR`, `-h`.

**Post-step-lər** (`IModulePlan.postSteps`): `npm install` və bütün komandalar (`add-eslint`) uğurlu olandan sonra işləyir. Hər addımın `label`, `run(cwd)` və `manualNote` sahələri var. `--dry-run`-da "Would run" siyahısında göstərilir. `--no-install` və ya uğursuz install olanda `manualNote` "Next steps"-ə düşür.

Sınaq üçün tam qeyri-interaktiv komanda:
```bash
naic-setup --yes --only=commit-sheriff,lint,team-libs --project=ECIS --modules=PRO --on-conflict=overwrite
```
Commit formatı: `(ECIS-1) [PRO] feat(App): mesaj`. Branch: `feature/PRO-ECIS-1-qisa-tesvir`.

## Hissələr və vacib məntiq

### commit-sheriff (CORE)
- Modul adı yoxlanılır: `/^[A-Z][A-Z0-9]*$/`. Məsələn, "12" rədd olunur.

### lint (CORE)
- Proyektdə **ESLint 10** varsa, `eslint` və `@eslint/js` `^9`-a endirilir (`versionChanges`). Səbəb: eslint-plugin-react 7.37 ESLint 10-da çökür (`contextOrFilename.getFilename is not a function`), import/jsx-a11y plugin-lərinin peer aralığı isə ^9-da bitir.
- `typescript` yoxdursa, `^5` əlavə olunur.
- `overrides['@vitest/eslint-plugin'] = { typescript: '$typescript' }`. Səbəb: həmin plugin TS ≥6 istəyir, @typescript-eslint isə <6.1.
- `typescript` 7-dirsə, `~6.0`-a endirilir. typescript-eslint TS 7-ni dəstəkləmir, ən son Vite şablonu isə TS 7 ilə gəlir.
- Post-step-lər: `.prettierrc.js` → `.prettierrc.cjs`; `eslint.config.mjs`-ə `projectService: true` əlavə olunur (Vite-in references-li `tsconfig.json`-u üçün); `eslint.config.js` varsa, silinir (backup-da qalır).
- Mövcud `lint` skripti (məsələn, `oxlint`) saxlanılır, bu barədə qeyd göstərilir.

### team-libs (OPTIONAL)
- Hər paketin `rendering` sahəsi var: `csr` | `ssr` | `both`. Proyektdə `next` varsa SSR, yoxdursa CSR sayılır.
  - CSR: servios, syncraft
  - SSR: proxy-bridge
  - CSR+SSR: everyday-helper, tanstack-cacher, mhlang, proofix, iki ESLint plugin
- Hər paketin bir də `requires` şərti var: tanstack-cacher üçün `@tanstack/react-query`, proofix üçün `zod`, React paketləri üçün `react`. Şərt ödənmirsə, paket təklif olunmur.
- Siyahıda etiket paket adının yanında göstərilir: `servios [CSR]`.
- **Default seçim:** ESLint plugin-ləri, proyektdə artıq olan paketlər və Next-də proxy-bridge (`recommendedFor: 'next'`). `--yes` rejimində yalnız bunlar quraşdırılır.
- ESLint plugin-ləri üçün `eslint.config.naic.mjs` yaradılır, həmçinin `overrides[plugin] = { eslint: '$eslint' }` əlavə olunur. Post-step onu avtomatik olaraq `eslint.config.js`-ə, o yoxdursa `.mjs`-ə qoşur.
- Təklif olunmayan paketlər qeyd sətrində göstərilir: "Not offered (not for this CSR project)" və "(project has no matching dependency)".

### package.json yazılması
- Yalnız çatışmayan paketlər və overrides əlavə olunur. Mövcud versiyalar saxlanılır və "versions kept" sətrində göstərilir. İstisna: `versionChanges`.

## commit-sheriff 3.0.1-in bilinən problemləri (upstream)

Toolkit 1, 2, 3, 5, 6 və 7-ni öz tərəfində həll edir. 4 hələ açıqdır.

1. `type: module` proyektində `.prettierrc.js` işləmir. Toolkit onun adını `.cjs` edir.
2. Plugin-lərin versiyası təyin edilmir, TypeScript peer konflikti olur. Toolkit bunu overrides ilə həll edir.
3. add-eslint ESLint 10-a toxunmur. Toolkit onu ^9-a endirir.
4. Hələ commit-i olmayan (unborn) branch yoxlanılmır.
5. `eslint.config.js` `eslint.config.mjs`-i kölgədə qoyur. Toolkit onu silir.
6. `parserOptions.project: true` references-li tsconfig-də işləmir. Toolkit `projectService` əlavə edir.
7. typescript-eslint TS 7-ni dəstəkləmir. Toolkit TS-i `~6.0`-a endirir.

## Lokal test (npm-siz)

```bash
cd ~/Documents/NAIC/naic-toolkit && npm run build && cd packages/setup && npm link
```
```bash
cd ~/Documents/test && naic-setup --dry-run
```

Link bir dəfə qurulur. Bundan sonra yalnız `npm run build` kifayətdir.

Avtomatik interaktiv test üçün `expect` istifadə et. Terminal enini mütləq təyin et, yoxsa çıxış hər sətirdə bir simvol olur:
```
expect -c 'set stty_init "columns 140 rows 50"; spawn node .../dist/cli.js --dry-run --only=team-libs; ...'
```

## Commit tarixçəsi

```
2ba0dca feat(team-libs): offer team packages by CSR/SSR rendering and label each one
f2a6028 feat(team-libs): label packages by React/Next, keep servios off Next and preselect proxy-bridge on Next
5bcc390 fix(lint): keep ESLint on 9 and resolve the TypeScript peer for the commit-sheriff preset
0601b30 fix(setup): validate module names and pre-check only fitting team packages
31623ba fix(team-libs): let the ESLint plugins install next to ESLint 10
9130059 fix(lint): warn when eslint.config.js shadows the commit-sheriff config
a71ba10 refactor: limit the toolkit to the team's own npm packages
4f162a0 feat: add naic-toolkit with @naic/setup CLI and team packages
```

## Açıq qalan işlər və qərarlar (istifadəçidən asılıdır)

- **GitLab remote və push:** URL lazımdır.
- **npm-ə publish:** `@naic` scope-u, registry (public npm və ya daxili), publish hüququ kimdə olacaq. Hazırda `publishConfig.access` = `restricted`.
- **commit-sheriff upstream düzəlişləri:** yuxarıdakı 1–5. Paketin müəllifi huseyn01-dir.
- **Kompromislər (izlənməlidir):** ESLint 9 artıq rəsmi dəstəklənmir (npm "deprecated" xəbərdarlığı verir), amma preset-in plugin-ləri 10-da işləmir. TypeScript 7 → 6 endirilməsi də müvəqqəti həldir. Plugin-lər yeni versiyaları dəstəkləyəndə bu endirmələr silinməlidir.
- **Toolkit-in öz avtomatik testləri yoxdur.** Hər şey əllə, müvəqqəti proyektlərdə yoxlanılır.
- **Son vəziyyət:** təzə Vite 8 (oxlint, TS 7) və Next 16 (ESLint 10) proyektlərində real qurulum yoxlanılıb:
  - `npm install` ERESOLVE-siz keçir.
  - `tsc` keçir.
  - `vite build` / `next build` keçir.
  - `eslint src` preset, Prettier və komanda qaydaları ilə işləyir.
  - Səhv commit mesajı rədd olunur, düzgün mesaj qəbul olunur.

  İstifadəçi bu son versiyanı öz `test` qovluğunda hələ yoxlamayıb.

## Yeni paket əlavə etmək

`packages/setup/src/modules/teamLibs.ts` faylındakı `TEAM_LIBS` siyahısına bir obyekt əlavə et: `name`, `kind`, `rendering`, `version`, `requires`, `hint`, və lazım olsa `note`, `configImport`, `recommendedFor`. Sonra `README.md`-dəki "Paketlər" cədvəlini yenilə.
