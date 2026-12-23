# knightkit

Komandanın öz yazdığı npm paketlərini istənilən proyektə bir əmrlə quraşdırır.

```bash
npx knightkit
```

## Paketlər

| Paket | Hissə | Harada | Nə üçün | Render | Şərt | Müəllif |
|---|---|---|---|---|---|---|
| [`commit-sheriff`](https://www.npmjs.com/package/commit-sheriff) | `commit-sheriff`, `lint` (CORE) | devDependencies | branch və commit yoxlaması, ESLint + Prettier | — | — | huseyn01 |
| [`servios`](https://www.npmjs.com/package/servios) | `team-libs` | dependencies | API client, provider-lər, caching | CSR | `react` | hesenv07, hhasanli |
| [`everyday-helper`](https://www.npmjs.com/package/everyday-helper) | `team-libs` | dependencies | React hook-ları və helper-lər | CSR+SSR | `react` | hhasanli, hesenv07 |
| [`tanstack-cacher`](https://www.npmjs.com/package/tanstack-cacher) | `team-libs` | dependencies | TanStack Query cache helper-ləri | CSR+SSR | `@tanstack/react-query` | hhasanli, sahira23 |
| [`proxy-bridge`](https://www.npmjs.com/package/proxy-bridge) | `team-libs` | dependencies | Next.js token proxy, httpOnly cookie | SSR | `next` | themirzaliyev |
| [`syncraft`](https://www.npmjs.com/package/syncraft) | `team-libs` | dependencies | tab-lar arasında sinxron state | CSR | `react` | hesenv07 |
| [`proofix`](https://www.npmjs.com/package/proofix) | `team-libs` | dependencies | Zod validatorları: ad, parol, IBAN, IP | CSR+SSR | `zod` | hesenv07 |
| [`mhlang`](https://www.npmjs.com/package/mhlang) | `team-libs` | dependencies | React və Next.js üçün type-safe i18n | CSR+SSR | `react` | mhmmdhsynv |
| [`eslint-plugin-sort-by-length`](https://www.npmjs.com/package/eslint-plugin-sort-by-length) | `team-libs` | devDependencies | import, prop, field sıralaması uzunluğa görə | CSR+SSR | — | tamerlan93 |
| [`eslint-plugin-code-conventions`](https://www.npmjs.com/package/eslint-plugin-code-conventions) | `team-libs` | devDependencies | handler/boolean adları, `import type`, fayl strukturu | CSR+SSR | — | tamerlan93 |

## Quraşdırma

Proyektin kök qovluğunda (`package.json` olan yer):

```bash
npx knightkit
```

CLI belə işləyir:

1. Proyekti skan edir və hər hissə üçün `✔ installed` / `◐ partial` / `✖ missing` göstərir.
2. CORE hissələr (`commit-sheriff`, `lint`) həmişə quraşdırılır.
3. `team-libs`-də paketləri checkbox siyahısından seçirsiniz. Siyahıda yalnız proyektə uyğun
   paketlər görünür. ESLint plugin-ləri və proyektdə artıq olan paketlər əvvəlcədən işarəlidir,
   qalan kitabxanaları lazım olduqda özünüz seçirsiniz.
4. Mövcud fərqli fayl üçün soruşur:
   - **merge**: yalnız JSON fayllarda işləyir. Sizin dəyərləriniz qalır, çatışmayan key-lər əlavə olunur.
   - **skip**: fayl olduğu kimi qalır.
   - **overwrite**: fayl əvəz olunur, köhnəsi saxlanılır.
5. `package.json`-a çatışmayan paketləri və script-ləri əlavə edir. Mövcud olanlara toxunmur.
6. `npm install` və lazımi post-install əmrlərini işə salır.

Əvəz olunan və ya merge olunan hər fayl əvvəlcə `.knightkit-backup/<tarix>/` qovluğuna kopyalanır. Bu
qovluq `.gitignore`-a avtomatik əlavə olunur.

### Flag-lar

| Flag | Nə edir |
|---|---|
| `--yes` | Heç nə soruşmur. CORE hissələr və proyektdə artıq olan hissələr quraşdırılır. Konfliktdə `skip` seçilir. |
| `--only=team-libs` | Yalnız sadalanan hissələri quraşdırır: `commit-sheriff`, `lint`, `team-libs`. |
| `--project=ECISP` | `.commitsheriffrc.json` üçün Jira project key. Hərflə başlamalı, yalnız böyük hərf və rəqəm olmalıdır. Sualsız rejimdə və proyektdə `.commitsheriffrc.json` yoxdursa, məcburidir. |
| `--modules=PRO,AUTH` | Branch və commit üçün modul siyahısı (`useModules: true` edir). Hər modul hərflə başlamalı, yalnız böyük hərf və rəqəm olmalıdır. |
| `--on-conflict=skip\|merge\|overwrite` | Sualsız rejimdə konfliktlər üçün seçim. |
| `--dry-run` | Heç nə yazmır, yalnız nəyin dəyişəcəyini göstərir. |
| `--no-install` | `npm install` və post-install əmrlərini işlətmir, onları siyahı kimi göstərir. |
| `--cwd=DIR` | Başqa qovluqda işləyir. |

Nümunələr:

```bash
npx knightkit --dry-run
npx knightkit --yes --only=commit-sheriff --project=ECISP --modules=PRO,AUTH,PRS
npx knightkit --yes --only=team-libs
```

## Hissələr

### commit-sheriff (CORE)

`.husky/pre-commit`, `.husky/commit-msg`, `.commitsheriffrc.json`, `husky` + `commit-sheriff`
devDependency-ləri və `prepare: husky` script-i.

Hook-lar quraşdırılmış `commit-sheriff` paketinin `templates/` qovluğundan götürülür. Hook
şablonunu yeniləmək üçün `commit-sheriff`-in yeni versiyası buraxılır, toolkit isə avtomatik ən
son versiyanı götürür.

Proyektə məxsus dəyişiklikləri olan hook-lar konflikt kimi göstərilir. Default seçim `skip`-dir.

Jira project key-i flag-dan (`--project`), mövcud `.commitsheriffrc.json`-dan və ya interaktiv
sualdan götürülür. Sualsız rejimdə heç biri yoxdursa, quraşdırma heç nə yazmadan dayanır.
`--dry-run` belə halda dayanmır, `PROJ` göstərir və qeyd yazır.

Proyekt git reposunun kökündə deyilsə (məsələn, monorepo-da alt paketdirsə), hissə atlanır. Səbəb:
git hook-ları reponun kökündən işə salır, `.commitsheriffrc.json` da orada axtarılır. "Next steps"-də
kök qovluq üçün əmr göstərilir.

### lint (CORE)

`npx commit-sheriff add-eslint` işə düşür: `eslint.config.mjs`, `eslint.config.commit-sheriff.mjs`,
`.prettierrc.js` və lint-staged bloku.

`add-eslint` bu faylları həmişə üzərinə yazır. Ona görə proyektdə artıq ESLint və ya Prettier
config-i varsa, toolkit əvvəlcə soruşur. `--yes` rejimində yalnız `--on-conflict=overwrite`
verilibsə işə düşür.

**ESLint 10:** commit-sheriff preset-i (`eslint-plugin-react`, `eslint-plugin-import`,
`eslint-plugin-jsx-a11y`) ESLint 10-da işləmir: `eslint-plugin-react` qaydaları yüklənəndə çökür.
Ona görə lint quraşdırılanda proyektdəki `eslint` və `@eslint/js` 10-dursa, `^9`-a endirilir
("versions changed" sətri). Yeni Vite proyektləri default olaraq ESLint 10 ilə gəlir.

**TypeScript:** `add-eslint`-in qurduğu `@vitest/eslint-plugin` TypeScript 6+ istəyir, qalan
plugin-lər isə TypeScript 5. Sonrakı `npm install` `ERESOLVE` ilə dayanmasın deyə
`package.json`-a `overrides` yazılır: `"@vitest/eslint-plugin": { "typescript": "$typescript" }`.

**TypeScript 7:** `typescript-eslint` TypeScript 7-ni dəstəkləmir ("does not support TS 7.0"),
ESLint ümumiyyətlə açılmır. Ən son Vite şablonu TypeScript 7 ilə gəlir. Ona görə proyektdəki
`typescript` 7-dirsə, `~6.0`-a endirilir. TypeScript 6 eyni kodu build edir (`tsc -b`, `vite build`
yoxlanılıb).

**Quraşdırmadan sonra avtomatik addımlar** (`npm install` və `add-eslint` uğurlu olanda):

- `.prettierrc.js` → `.prettierrc.cjs`: `.cjs` həm `"type": "module"` olan, həm də olmayan
  proyektdə işləyir.
- `eslint.config.mjs`-ə TypeScript faylları üçün `projectService: true` əlavə olunur. Preset-in
  `project: true` ayarı Vite-in `tsconfig.json`-unda işləmir, çünki o fayl yalnız `references`
  saxlayır ("file was not found in any of the provided project(s)").
- Eyni fayla `{ ignores: ['eslint.config.*.mjs', '.knightkit-backup/**'] }` əlavə olunur. Yaradılan
  `eslint.config.commit-sheriff.mjs`, `eslint.config.knightkit.mjs` və backup-lar heç bir tsconfig-də
  olmadığı üçün `eslint .` onlarda parsing xətası verirdi.
- Proyektdə `eslint.config.js` varsa, silinir, çünki ESLint onu `.mjs`-dən əvvəl oxuyur. Köhnə nüsxə
  `.knightkit-backup/`-dadır. Lazım olan qaydaları, məsələn `react-refresh`, oradan `eslint.config.mjs`-ə
  köçürün.

`--dry-run` bu addımları "Would run" siyahısında göstərir. `--no-install` verilsə və ya install
uğursuz olsa, onlar "Next steps"-də əl addımı kimi yazılır.

Mövcud `lint` skripti saxlanılır. Məsələn, yeni Vite-də o, `oxlint`-dir. Komandanın qaydaları
ESLint ilə `npm run lint:fix` və pre-commit hook vasitəsilə işləyir. Bu barədə "Next steps"-də qeyd
göstərilir.

Köhnə `.eslintrc.*` faylları, həmçinin `eslint.config.cjs`, `.ts`, `.mts`, `.cts` silinmir. ESLint
`eslint.config.mjs`-i onlardan əvvəl oxuyur, ona görə onlar artıq işləmir. CLI bunu "Next steps"
bölməsində göstərir.

Prettier `.prettierrc`, `.prettierrc.json`, `.prettierrc.yaml`, `.prettierrc.mjs` kimi faylları
`.prettierrc.cjs`-dən əvvəl oxuyur. Ona görə bu fayllar `.prettierrc.cjs` yarandıqdan sonra silinir,
köhnə nüsxələr `.knightkit-backup/`-da qalır. `package.json`-dakı `"prettier"` açarına toxunulmur, onun
üçün "Next steps"-də qeyd göstərilir.

### team-libs

- **Render növü:** `next` olan proyekt SSR, qalanları (Vite və s.) CSR sayılır. SSR proyektində
  `[SSR]` və `[CSR+SSR]`, CSR proyektində `[CSR]` və `[CSR+SSR]` paketləri təklif olunur. Məsələn,
  `servios` və `syncraft` Next-də, `proxy-bridge` Vite-də göstərilmir.
- **Şərt:** proyektdə şərtdəki paket yoxdursa, kitabxana təklif olunmur. Məsələn, `proofix` yalnız
  `zod` olan, `tanstack-cacher` yalnız `@tanstack/react-query` olan proyektdə.
- **Etiket:** siyahıda hər paketin adının yanında `[CSR]`, `[SSR]` və ya `[CSR+SSR]` yazılır.
- **Default seçim:** ESLint plugin-ləri, proyektdə artıq olan paketlər və Next proyektində
  `proxy-bridge`. `--yes` rejimində də yalnız bunlar quraşdırılır, qalanları interaktiv rejimdə
  seçilir.
- **Köhnə versiya:** proyektdə paket artıq varsa, versiyası dəyişdirilmir. Fərq "versions kept"
  sətrində göstərilir.
- **mhlang:** quraşdırılandan sonra `npx mhlang init` ilə i18n strukturu yaradılır.
- **ESLint plugin-ləri:** `eslint.config.knightkit.mjs` yaradılır (hər plugin-in `flat/recommended`
  config-i). Quraşdırmadan sonra o, avtomatik olaraq ESLint config-inə qoşulur:

  ```js
  import teamConventions from './eslint.config.knightkit.mjs';
  // ...
  const projectConfig = [...];

  export default [...[projectConfig].flat(), ...teamConventions];
  ```

  Qoşulma `add-eslint`-dən sonra işləyir, ona görə üzərinə yazılmır. Hədəf fayl ESLint-in özünün
  oxuduğu ilk fayldır: `eslint.config.js`, `.mjs`, `.cjs`, `.ts`, `.mts`, `.cts` sırası ilə. Heç biri
  yoxdursa, `eslint.config.mjs` yaradılır. Fayl artıq `eslint.config.knightkit.mjs`-i import edirsə,
  toxunulmur. Fayl parser (acorn) ilə oxunur və yalnız `export default` ifadəsi dəyişdirilir, qalan kod
  və şərhlər olduğu kimi qalır. Toolkit yalnız `.js` və `.mjs` fayllarını dəyişir. Hədəf `.cjs`/`.ts`
  faylıdırsa, `export default` yoxdursa (məsələn, `module.exports`) və ya funksiya export olunursa,
  "Next steps"-də əl addımı göstərilir.
- **ESLint 10:** hər iki plugin-in `peerDependencies`-i `eslint ^8.57 || ^9`-dur, amma ESLint 10-da
  da işləyir. Install `ERESOLVE` ilə dayanmasın deyə `package.json`-a `overrides` yazılır
  (`"eslint": "$eslint"`). Proyektdə ESLint yoxdursa, `eslint@^9.0.0` əlavə olunur.
  Plugin-lərin peer aralığı `^10`-u əhatə edəndən sonra bu `overrides` silinə bilər.
- **Versiyalar** `packages/setup/src/modules/teamLibs.const.ts`-dəki `TEAM_LIBS` siyahısındadır. Yeni
  versiya çıxanda orada yeniləyin.

## Məlum problemlər (commit-sheriff 3.0.1)

Bu problemlər toolkit-də deyil, `commit-sheriff` paketindədir və orada düzəldilməlidir:

1. **`add-eslint` `.prettierrc.js` faylını `module.exports` ilə yazır.** `package.json`-da
   `"type": "module"` olan proyektlərdə (yeni Vite proyektlərində default belədir) Prettier və
   lint-staged bu səbəbdən dayanır. Toolkit faylın adını avtomatik `.prettierrc.cjs` edir.
2. **`add-eslint` plugin-ləri versiyasız (`latest`) və `--legacy-peer-deps` ilə quraşdırır.**
   `@vitest/eslint-plugin@1.6+` TypeScript 6 istəyir, `@typescript-eslint` isə `<6.1`. Toolkit
   bunu `overrides` ilə keçir (yuxarıda "lint" bölməsinə baxın).
3. **`add-eslint` proyektdə artıq olan ESLint 10-a toxunmur**, amma preset-i ESLint 10-da işləmir.
   Toolkit ESLint-i `^9`-a endirir.
4. **İlk commit-dən əvvəl branch adı yoxlanmır.** Hook bu halı "Detached HEAD" kimi görür.
5. **`add-eslint` `eslint.config.mjs` yazır, amma mövcud `eslint.config.js`-ə toxunmur.** ESLint
   `eslint.config.js`-i `.mjs`-dən əvvəl oxuyur, ona görə yeni config işləmir. Vite proyektlərində
   bu fayl default olaraq var idi. Toolkit onu silir, köhnə nüsxə `.knightkit-backup/`-da qalır.
6. **Preset `parserOptions.project: true` istifadə edir.** Vite-in `tsconfig.json`-u yalnız
   `references` saxlayır, ona görə hər `.ts`/`.tsx` faylında parsing xətası çıxır. Toolkit
   `projectService: true` əlavə edir.
7. **Preset-in ignore siyahısında `**/*.config.mjs` var**, amma `eslint.config.commit-sheriff.mjs`
   bu nümunəyə uyğun gəlmir, ona görə `eslint .` öz konfiq faylında parsing xətası verir. Toolkit
   `eslint.config.*.mjs` və `.knightkit-backup/**` üçün ignore əlavə edir.
8. **Preset `typescript-eslint` ilə gəlir, o isə TypeScript 7-ni dəstəkləmir.** Toolkit
   TypeScript-i `~6.0`-a endirir.

## Claude Code plugin

Repo həm də Claude Code plugin-idir:

```
/plugin marketplace add <bu reponun git URL-i>
/plugin install knightkit@knightkit
```

Sonra istənilən proyektdə `/knightkit:setup` əmrini işlədin. Əmr əvvəlcə `--dry-run` göstərir və hansı
hissələrin quraşdırılacağını sizdən soruşur.

## Struktur

```
packages/
  setup/            knightkit — CLI (npx knightkit)
    src/core/       kontekst, fayl konfliktləri, package.json patch, merge, ESLint config wrap
    src/modules/    commitSheriff.ts, lint.ts, teamLibs.ts (+ teamLibs.const.ts: TEAM_LIBS), registry.ts
.claude-plugin/     plugin.json, marketplace.json
commands/setup.md   /knightkit:setup
```

Paketlərin kodu bu repoda deyil, hər biri öz reposundadır və npm-dən quraşdırılır.

## Development

```bash
npm install
npm run build
npm run type-check
node packages/setup/dist/cli.js --cwd=/path/to/test-project --dry-run
```

## Yeni paket əlavə etmək

Komandanın yeni npm paketi `packages/setup/src/modules/teamLibs.const.ts`-dəki `TEAM_LIBS` siyahısına
əlavə olunur:

```ts
{
  name: 'my-package',
  kind: 'dependency',          // və ya 'eslint-plugin' (devDependencies-ə gedir)
  rendering: 'both',           // 'csr' — yalnız Vite/SPA, 'ssr' — yalnız Next, 'both' — hər ikisi
  version: '^1.0.0',
  requires: 'react',           // bu paket proyektdə yoxdursa təklif olunmur; null — həmişə
  hint: 'bir sətirlik izah (müəllif)',
  note: 'quraşdırmadan sonra göstəriləcək addım', // məcburi deyil
},
```

Sonra bu README-dəki "Paketlər" cədvəlini yeniləyin.

## Yayım

`knightkit` npmjs.com-da scope-suz, açıq (public) paket kimi yayımlanır. `prepack` əvvəlcə build edir:

```bash
npm login
npm publish -w knightkit
```

npm səhifəsində görünən README `packages/setup/README.md`-dir (ingiliscə). Paketlər, flag-lar və ya davranış
dəyişəndə onu da yeniləyin. README yalnız yeni versiya publish olunanda npm-də dəyişir.
