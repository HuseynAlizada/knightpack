# naic-toolkit

NAIC frontend komandası üçün vahid toolkit. Bir əmrlə istənilən proyektə commit qaydalarını,
lint/format ayarlarını, Claude Code playbook-unu, MCP serverlərini, AI review job-unu və test
mühitini quraşdırır.

```bash
npx @naic/setup
```

## Quraşdırma

Proyektin kök qovluğunda (`package.json` olan yer):

```bash
npx @naic/setup
```

CLI belə işləyir:

1. Proyekti skan edir və hər hissə üçün `✔ installed` / `◐ partial` / `✖ missing` göstərir.
2. CORE hissələr həmişə quraşdırılır.
3. OPTIONAL hissələri checkbox siyahısı kimi soruşur. Proyektdə artıq olanlar əvvəlcədən işarələnir.
4. Mövcud fərqli fayl üçün soruşur:
   - **merge**: yalnız JSON fayllarda işləyir. Sizin dəyərləriniz qalır, çatışmayan key-lər əlavə olunur.
   - **skip**: fayl olduğu kimi qalır.
   - **overwrite**: fayl əvəz olunur, köhnəsi saxlanılır.
5. `package.json`-a çatışmayan script və devDependency-ləri əlavə edir. Mövcud olanlara toxunmur.
6. `npm install` və lazımi post-install əmrlərini işə salır.

Əvəz olunan, merge olunan və ya üzərinə blok əlavə olunan hər fayl əvvəlcə
`.naic-backup/<tarix>/` qovluğuna kopyalanır. Bu qovluq `.gitignore`-a avtomatik əlavə olunur.

### Flag-lar

| Flag | Nə edir |
|---|---|
| `--yes` | Heç nə soruşmur. CORE hissələr və proyektdə artıq olan OPTIONAL hissələr quraşdırılır. Konfliktdə `skip` seçilir. |
| `--only=commit-sheriff,mcp` | Yalnız sadalanan hissələri quraşdırır. |
| `--project=ECISP` | `.commitsheriffrc.json` üçün Jira project key. |
| `--modules=PRO,AUTH` | Branch və commit üçün modul siyahısı (`useModules: true` edir). |
| `--on-conflict=skip\|merge\|overwrite` | Sualsız rejimdə konfliktlər üçün seçim. |
| `--dry-run` | Heç nə yazmır, yalnız nəyin dəyişəcəyini göstərir. |
| `--no-install` | `npm install` və post-install əmrlərini işlətmir, onları siyahı kimi göstərir. |
| `--cwd=DIR` | Başqa qovluqda işləyir. |

Nümunələr:

```bash
npx @naic/setup --dry-run
npx @naic/setup --yes --only=commit-sheriff --project=ECISP --modules=PRO,AUTH,PRS
npx @naic/setup --yes --only=mcp,ai-review --on-conflict=merge
```

## Hissələr

| ID | Səviyyə | Nə quraşdırır | Mənbə |
|---|---|---|---|
| `commit-sheriff` | CORE | `.husky/pre-commit`, `.husky/commit-msg`, `.commitsheriffrc.json`, `husky` + `commit-sheriff`, `prepare: husky` | npm-dəki [`commit-sheriff`](https://www.npmjs.com/package/commit-sheriff) |
| `lint` | CORE | `npx commit-sheriff add-eslint`: `eslint.config.mjs`, `eslint.config.commit-sheriff.mjs`, `.prettierrc.js`, lint-staged bloku | `commit-sheriff` |
| `claude-playbook` | CORE | `.claude/` rules, skills, agents, `settings.json`; yoxdursa `CLAUDE.md` | `@naic/claude-playbook` |
| `mcp` | OPTIONAL | `.mcp.json`: Jira, GitLab, Slack | `@naic/mcp-config` |
| `ai-review` | OPTIONAL | `.gitlab-ci.yml`-ə `naic-ai-review` job-u | `@naic/ci-review` |
| `vitest` | OPTIONAL | `vitest.config.ts`, `tests/setup.ts`, `mock/server.ts`, `mock/handlers.ts`, test devDependencies | `@naic/setup/templates/vitest` |

### commit-sheriff

Hook-lar quraşdırılmış `commit-sheriff` paketinin `templates/` qovluğundan götürülür. Hook
şablonunu yeniləmək üçün `commit-sheriff`-in yeni versiyası buraxılır, toolkit isə avtomatik
ən son versiyanı götürür.

Proyektə məxsus dəyişiklikləri olan hook-lar (məsələn, vms-admin-də yalnız stage olunmuş test
fayllarının işlədilməsi) konflikt kimi göstərilir. Default seçim `skip`-dir.

### lint

`commit-sheriff add-eslint` `eslint.config.mjs`, `.prettierrc.js` və lint-staged blokunu həmişə
üzərinə yazır. Ona görə proyektdə artıq ESLint və ya Prettier config-i varsa, toolkit əvvəlcə
soruşur. `--yes` rejimində yalnız `--on-conflict=overwrite` verilibsə işə düşür.

Köhnə `.eslintrc.*` faylları silinmir. ESLint 9 `eslint.config.mjs` olanda onları nəzərə almır,
bunu CLI "Next steps" bölməsində göstərir.

### claude-playbook

İki profil var:

- `base`: ümumi rule-lar (`general`, `code-style`, `types`, `security`, `testing`,
  `processes`, `git-workflow`, `jira`), 7 agent, git/jira/review skill-ləri və `settings.json`.
- `ecis-react`: antd + styled-components stack-i üçün `api-layer`, `styling`, `dates`, `state`,
  `components` rule-ları və `api`, `component`, `translate` skill-ləri. Proyektdə `antd` və
  `styled-components` varsa avtomatik seçilir.

Şablonlar ECIS/vms-admin-in `.claude/` qovluğundan götürülüb. `git-workflow.md` və `jira.md`
commit-sheriff formatına uyğun yenidən yazılıb.

Bəzi rule-larda nümunə kimi hələ də ECIS yolları qalıb, məsələn `code-style.md`-dəki
`~/packages` və `~/app` import qrupları. Bunları komanda ilə birlikdə yoxlamaq lazımdır.

Proyektin öz rule-ları `.claude/rules/local/` qovluğunda saxlanmalıdır, toolkit ora heç vaxt
yazmır. `settings.json` merge olunanda `permissions.allow` və `deny` siyahıları birləşdirilir.
Quraşdırılmış versiya `.claude/naic-playbook.json` faylına yazılır.

### mcp

Hər server `.mcp.json`-a yazılır:

- **Jira:** `https://mcp.atlassian.com/v1/mcp` (OAuth)
- **GitLab:** `@zereight/mcp-gitlab`. Token `${GITLAB_PERSONAL_ACCESS_TOKEN}` env dəyişənindən
  oxunur, faylda saxlanmır. API URL default olaraq `git remote`-dan götürülür.
- **Slack:** `https://mcp.slack.com/mcp` (OAuth)

> Server URL-ləri və GitLab MCP paketi komanda tərəfindən təsdiqlənməyib. İstifadədən əvvəl
> `packages/mcp-config/templates/servers.json`-u yoxlayın.

### ai-review

`.gitlab-ci.yml`-in sonuna `naic-ai-review` job-u əlavə olunur. Job yalnız merge request
pipeline-larında, `.pre` stage-də işləyir və `allow_failure: true`-dur.

Job `npx -y @naic/ci-review` əmrini işə salır. Bu skript:

1. `git diff base...HEAD` götürür (200 KB-a qədər).
2. Diff-i Claude Code-a (`claude -p`) verir. Prompt kimi proyektin
   `.claude/agents/code-reviewer.md` faylından istifadə olunur.
3. Nəticəni MR-a qeyd (note) kimi yazır.

GitLab CI/CD variables (masked):

| Dəyişən | Məcburi | Qeyd |
|---|---|---|
| `ANTHROPIC_API_KEY` | bəli | |
| `GITLAB_REVIEW_TOKEN` | bəli | `api` scope, MR-a note yazmaq üçün |
| `CLAUDE_REVIEW_MODEL` | xeyr | boş qalsa CLI-ın default modeli istifadə olunur |

> Proyektlər ortaq pipeline-ları `include` edir (`infra/pipelines`, `devops/pipeline-frontend`).
> Bu pipeline-ların merge request pipeline-ı ilə necə işlədiyi yoxlanmayıb, ona görə ilk
> quraşdırmanı bir proyektdə sınayın.

### vitest

- **Vitest artıq qurulubsa** (`vitest` dependency var): config və setup fayllarına toxunulmur.
  Yalnız çatışmayan test paketləri və `test` / `test:run` script-ləri əlavə olunur. Səbəb:
  `vitest.config.ts` yaradılsa, Vitest `vite.config` içindəki `test:` blokunun əvəzinə onu
  götürəcəkdi.
- **Vite proyektlərində:** `vitest.config.ts` `vite.config`-i `mergeConfig` ilə genişləndirir.
  Bu, `vite.config` obyekt export etdikdə işləyir.
- **Next.js və digər proyektlərdə:** `@vitejs/plugin-react` və `vite-tsconfig-paths` ilə ayrıca
  config yaradılır.
- **`vitest` `~4.0.6`-ya bağlanıb:** npm 10.9 `vitest@4.1+`-ı quraşdırarkən çökür
  (`Cannot read properties of null (reading 'edgesOut')`). npm 11-də bu problem yoxdur.

## Məlum problemlər (commit-sheriff 3.0.1)

Bu problemlər toolkit-də deyil, `commit-sheriff` paketindədir və orada düzəldilməlidir:

1. **`add-eslint` `.prettierrc.js` faylını `module.exports` ilə yazır.** `package.json`-da
   `"type": "module"` olan proyektlərdə (yeni Vite proyektlərində default belədir) Prettier və
   lint-staged bu səbəbdən dayanır. Hələlik faylın adını `.prettierrc.cjs` etmək kifayətdir.
2. **`add-eslint` plugin-ləri versiyasız (`latest`) və `--legacy-peer-deps` ilə quraşdırır.**
   `@vitest/eslint-plugin@1.6+` TypeScript 6 istəyir, `@typescript-eslint` isə `<6.1`. Nəticədə
   TypeScript 5 olan proyektdə sonrakı adi `npm install` `ERESOLVE` ilə dayanır.
3. **İlk commit-dən əvvəl branch adı yoxlanmır.** Hook bu halı "Detached HEAD" kimi görür.

## Claude Code plugin

Repo həm də Claude Code plugin-idir:

```
/plugin marketplace add <bu reponun git URL-i>
/plugin install naic@naic
```

Sonra istənilən proyektdə `/naic:setup` əmrini işlədin. Əmr əvvəlcə `--dry-run` göstərir və hansı
hissələrin quraşdırılacağını sizdən soruşur.

## Struktur

```
packages/
  setup/            @naic/setup — CLI (npx @naic/setup)
    src/core/       kontekst, fayl konfliktləri, package.json patch, merge
    src/modules/    hər hissə ayrıca modul + registry.ts
    templates/      vitest şablonları
  claude-playbook/  @naic/claude-playbook — .claude/ şablonları (base, ecis-react)
  mcp-config/       @naic/mcp-config — MCP server şablonları
  ci-review/        @naic/ci-review — GitLab CI job şablonu + review skripti
.claude-plugin/     plugin.json, marketplace.json
commands/setup.md   /naic:setup
```

commit-sheriff bu repoda deyil, npm-dəki paketdən istifadə olunur.

## Development

```bash
npm install
npm run build
npm run type-check
node packages/setup/dist/cli.js --cwd=/path/to/test-project --dry-run
```

## Yeni hissə əlavə etmək

1. Şablonlar başqa proyektlərdə də lazımdırsa, `packages/<ad>/` altında yeni paket yaradın:
   `package.json` (`"files": ["templates"]`) və `templates/` qovluğu. Sonra paketi
   `packages/setup/package.json`-a dependency kimi əlavə edin.
2. `packages/setup/src/modules/<ad>.ts` faylını yaradın:

   ```ts
   export default defineModule<TAnswer>({
     id: 'my-part',
     tier: 'optional',
     label: 'My part',
     hint: 'bir sətirlik izah',
     detect(ctx) { return 'missing'; },
     async ask(ctx, io) { },
     plan(ctx, answer) {
       const plan = emptyPlan();
       plan.files.push({ path: 'x.json', kind: 'json', content: '...' });
       return plan;
     },
   });
   ```

   - `detect`: `installed`, `partial` və ya `missing` qaytarır. OPTIONAL hissələrin əvvəlcədən
     işarələnməsi buna əsaslanır.
   - `ask` (məcburi deyil): yalnız `io.isInteractive` olanda sual verir. `--yes` rejimində
     default dəyərləri qaytarmalıdır.
   - `plan`: aşağıdakıları qaytarır:
     - `files`: `json` (merge mümkündür), `text` və ya `append` (marker yoxdursa blok əlavə olunur)
     - `scripts`, `devDependencies`: yalnız çatışmayanlar əlavə olunur
     - `commands`: `npm install`-dan sonra işləyir
     - `backups`: əmrlərdən əvvəl kopyalanacaq fayllar
     - `notes`: istifadəçiyə "Next steps" kimi göstərilir
3. Modulu `src/modules/registry.ts`-dəki `MODULES` siyahısına əlavə edin.
4. `TModuleId` tipinə yeni id-ni əlavə edin (`src/core/types.ts`).
5. Bu README-dəki "Hissələr" cədvəlini yeniləyin.

## v2 (hələ yoxdur)

- `@naic/tsconfig`: ortaq TypeScript ayarları. `strict` artıq bütün proyektlərdə açıqdır.
- `.editorconfig`, `.nvmrc`: Node versiyası DevOps ilə razılaşdırılandan sonra.
- `.vscode/`, `ONBOARDING.md`.

## Yayım

Paketlər hələ npm-ə publish olunmayıb. Publish etməzdən əvvəl bunlar razılaşdırılmalıdır:

- `@naic` scope-u kimə məxsusdur?
- Hansı registry istifadə olunacaq (npmjs.com və ya daxili GitLab registry)?
- Publish hüququ kimdə olacaq?

Paketlər bu ardıcıllıqla publish olunmalıdır:

1. `@naic/claude-playbook`, `@naic/mcp-config`, `@naic/ci-review`
2. `@naic/setup` (əvvəlki üç paketdən asılıdır)
