# CRM Application Audit

**Audit date:** 2026-12-10
**Repository:** `tabishsyed777/tabz-CRM-`
**Branch audited:** `arena/da4c33d6-tabz-crm` (branched from `main` @ `9041071`)
**Auditor:** Arena coding agent (senior QA / security / full-stack review)
**Scope requested:** full application — functionality, CRM workflows, auth & permissions, security, data integrity, edge cases, UI, performance, deployment readiness.

---

## 0. TL;DR — Read this first

**The application source code is not in the repository.** The `main` branch (and every other ref) contains exactly two files:

| File | Size | Content |
|------|------|---------|
| `LICENSE` | 1069 B | MIT licence text |
| `README.md` | **11 B** | The literal string `# tabz-CRM-` |

There is no `package.json`, no `prisma/`, no `src/`, no `app/`, no `pages/`, no `tests/`, no migrations, no `.env`. The repository has a single commit ("Initial commit") containing only those two files, and `git fsck` finds no dangling or lost objects that could hold the missing code. The commit tree in the GitHub API confirms the same two files.

The only application artefacts available are the **11 configuration files supplied as attachments** (`package.json`, `next.config.js`, `tsconfig.json`, `vitest.config.ts`, `tailwind.config.ts`, `postcss.config.js`, `docker-compose.yml`, `next-env.d.ts`) plus three planning documents (`README.md`, `PHASE_SUMMARY.md`, `TEST_PLAN.md`).

**Consequence:** it is impossible to run the app, exercise a single workflow, test any endpoint with real data, or verify any of the behaviour the planning documents claim. `pnpm dev` / `next build` both fail immediately because there is no `app/` or `pages/` directory, and Prisma has no schema to generate a client from.

**What I could still do, and did do:** I audited everything that *was* supplied — the configuration, the dependency manifest, and the claims made in `README.md` / `PHASE_SUMMARY.md` / `TEST_PLAN.md`. I installed the dependency tree, generated a lockfile, ran a real `npm audit`, reproduced four genuine configuration/MVP-blocking defects, fixed the clear low-risk ones, and added regression tests that fail on the original files and pass on the fixed ones.

**Is the CRM ready for real users?**
**No.** It cannot be started at all, because the source is absent. Separately, several artefacts that *are* present would have blocked a first run (a dependency conflict, a non-resolving test plugin, a missing test setup file, a type-checker misconfiguration), and the pinned Next.js version carries critical, actively-exploitable CVEs. None of these are cosmetic.

---

## 1. Plain-language summary

The project is described in its own documents as a complete, production-ready CRM with authentication and three roles, leads/contacts/companies/deals, a drag-and-drop pipeline, tasks, dashboards and reports, AI features, CSV import/export and a Meta Ads webhook integration. Based on the planning documents it is a substantial piece of work — `PHASE_SUMMARY.md` claims roughly 97 files and 14,400 lines of code across five completed phases.

**However, none of that code is present in the repository I was asked to audit.** I cannot confirm the application does *any* of what those documents describe, and the audit's honesty rules require me to say so plainly rather than infer that it works.

So the status is: **the delivery is not verifiable and not deployable as it stands.** Before any functional, security, or workflow review can be performed, the application source, the Prisma schema and migrations, the seed script, and the test suites need to be committed to `main` (or made available some other way). At that point a second pass can cover the roughly 200 checks this audit was asked to perform.

Everything I *could* verify, I did. Those findings are below and several of them are real bugs that would have cost time on the very first `pnpm install` / `pnpm test` / `pnpm build`.

---

## 2. Coverage table

Legend for **Result**: `Passed` · `Failed` · `Fixed` · `Not Tested`
Legend for **Verified by**: `ran` = actually executed in this audit · `read` = code/config inspected only · `n/a` = nothing to inspect

### 2.1 Modules & pages (from README / PHASE_SUMMARY)

| Module / page | Result | Verified by | Notes |
|---|---|---|---|
| Login page | Not Tested | none — source absent | Claimed by README; no file exists to inspect |
| Register / signup | Not Tested | none — source absent | Claimed by README |
| Password reset | Not Tested | none — source absent | Mentioned in README feature list only; no route listed even in the API docs |
| Dashboard | Not Tested | none — source absent | `PHASE_SUMMARY` claims 4 stat cards, activity feed, charts |
| Leads list / detail / create / edit / delete | Not Tested | none — source absent | API routes documented; no implementation present |
| Contacts, Companies | Not Tested | none — source absent | — |
| Deals + pipeline board (drag & drop) | Not Tested | none — source absent | `@dnd-kit` is in `package.json`; no UI code present |
| Tasks | Not Tested | none — source absent | — |
| Activities / notes timeline | Not Tested | none — source absent | — |
| Reports | Not Tested | none — source absent | Mentions Recharts |
| Settings (6 tabs incl. team, pipeline, integrations, security) | Not Tested | none — source absent | — |
| AI panels (score / summary / follow-up) | Not Tested | none — source absent | — |
| CSV import / export | Not Tested | none — source absent | — |
| Meta Ads settings & CAPI sync UI | Not Tested | none — source absent | — |
| Global search, user menu, dark mode, mobile nav | Not Tested | none — source absent | — |

### 2.2 API endpoints (from README §API Routes)

No route handler file exists for any of these. All are **Not Tested**.

| Endpoint | Result | Verified by |
|---|---|---|
| `GET/POST /api/leads` | Not Tested | none — source absent |
| `GET/PUT/DELETE /api/leads/[id]` | Not Tested | none — source absent |
| `GET/POST /api/contacts`, `/api/contacts/[id]` | Not Tested | none — source absent |
| `GET/POST /api/companies`, `/api/companies/[id]` | Not Tested | none — source absent |
| `GET/POST /api/deals`, `/api/deals/[id]` | Not Tested | none — source absent |
| `GET/POST /api/tasks`, `/api/tasks/[id]` | Not Tested | none — source absent |
| `POST /api/ai/score`, `/api/ai/summary`, `/api/ai/followup` | Not Tested | none — source absent |
| `POST /api/import`, `GET /api/export` | Not Tested | none — source absent |
| `GET/POST /api/webhooks/meta` | Not Tested | none — source absent |
| `POST /api/meta/sync` | Not Tested | none — source absent |
| NextAuth handler (`/api/auth/[...nextauth]`) | Not Tested | none — source absent |

### 2.3 Background jobs, scheduled tasks, integrations

| Item | Result | Verified by | Notes |
|---|---|---|---|
| Background/queue workers (Redis is in `docker-compose.yml`) | Not Tested | read | Redis is provisioned but no worker code exists in the repo to inspect; unclear whether Redis is actually used anywhere |
| Scheduled tasks / cron (e.g. overdue reminders) | Not Tested | none | No scheduler code present |
| AI provider integration | Not Tested | none — source absent | `ai` + `openai` declared in manifest |
| Meta Ads webhook + CAPI | Not Tested | none — source absent | `ENABLE_META_ADS` flag declared |
| Email / notifications | Not Tested | none | README lists as "next steps", so presumably absent by design |

### 2.4 Configuration & infrastructure (this is where the code *was* available)

| Item | Result | Verified by | Notes |
|---|---|---|---|
| Dependency manifest installs cleanly | **Fixed** | ran | `npm install` failed with `ERESOLVE` before fix; succeeds after |
| Test runner starts | **Fixed** | ran | Plugin not declared + setup file missing; now runs, 7/7 pass |
| TypeScript project type-checks | **Fixed** | ran | `tsc --noEmit` failed on iterables (no `target`); now exits 0 |
| Production build | **Failed** | ran | `next build` cannot run: no `app/` or `pages/` directory |
| Dev server boots | **Failed** | ran | Same root cause: no `app/` or `pages/` directory |
| Lint | **Failed** | ran | No ESLint config; `next lint` crashes on missing pages dir |
| Security headers (next.config.js) | **Fixed** | ran | Added HSTS, `Permissions-Policy`, disabled `X-Powered-By`, migrated `images.domains` → `remotePatterns` |
| Dependency vulnerabilities | **Failed** | ran | 29 total / 12 production-only; 1 production critical remains |
| `docker-compose.yml` validity | Not Tested | read | Docker is not installed in the audit sandbox; only read |
| Prisma schema + migrations | Not Tested | none — absent | Cannot generate client or verify schema |
| Seed script | Not Tested | none — absent | `package.json` references `prisma/seed.ts`, which does not exist |
| Environment variables documented | **Fixed** | ran | README documents them; added a safe `.env.example` and `.gitignore` |
| `.gitignore` | **Fixed** | ran | Was missing; `.env`, `.next`, `node_modules` would have been committable |
| Deployment (Vercel/Docker) | Not Tested | none | Nothing to deploy |

### 2.5 Requested review areas — overall status

| Area | Result | Why |
|---|---|---|
| 1. Functionality (every button/form/modal/filter…) | Not Tested | No UI source |
| 2. CRM workflows end-to-end | Not Tested | No UI/API source |
| 3. Authentication & permissions | Not Tested | No auth source; cannot confirm server-side RBAC |
| 4. Security | **Failed** (partial findings) | Dependency CVEs and header gaps confirmed; injection/XSS/CSRF/upload/rate-limit checks cannot be performed without source |
| 5. Data integrity | Not Tested | No schema, no queries |
| 6. Edge cases | Not Tested | Nothing to exercise |
| 7. Interface / responsive / a11y | Not Tested | Nothing to render |
| 8. Performance | Not Tested | Nothing to load-test |
| 9. Code & deployment readiness | **Failed** | Build, lint, type-check, install issues found and largely fixed |

---

## 3. Issues

Ordered Critical → Low. "Fix" means I changed it; "Recommendation" means it is beyond what I can safely change here (business logic / architecture / source that does not exist).

### CRITICAL

#### C1 — Application source code is absent from the repository
- **Location:** repository root / `main` branch.
- **Steps to reproduce:** `git clone` the repo, or `gh api repos/tabishsyed777/tabz-CRM-/git/trees/main?recursive=1` → only `LICENSE` and `README.md` (11 bytes). Then `npm install && npx next build` → `Error: Couldn't find any 'pages' or 'app' directory`.
- **Impact:** the application cannot be built, started, tested, reviewed, or deployed. Every functional, workflow, permission, security and data-integrity claim in `README.md` and `PHASE_SUMMARY.md` is unverifiable. This blocks the entire audit.
- **Recommendation:** commit the actual project (`src/`, `prisma/schema.prisma`, `prisma/migrations/`, `prisma/seed.ts`, `tests/`, `playwright.config.ts`, `middleware.ts`). Make sure `.gitignore` does not accidentally exclude source. Then re-run this audit against real code.

#### C2 — Production dependency `next@14.1.0` has four critical CVEs, including two unauthenticated RCEs
- **Location:** `package.json` → `dependencies.next`.
- **Verified by:** ran. `npm audit --omit=dev` reports `next` as **critical** with 26 advisories. The critical ones, with their patched versions (from the GitHub Advisory database):
  - `GHSA-p293-qw3h-jr36` — **Unauthenticated RCE on Windows-hosted servers** — patched in `15.5.24` / `16.3.3`.
  - `GHSA-2xp9-vwfh-vxw4` — **Unauthenticated RCE in the Image Optimization API via AVIF** — patched in `15.5.24` / `16.3.3`.
  - `GHSA-2464-fhr4-w9xw` — **Unauthenticated RCE in the Image Optimization API via SVG** — patched in `15.5.28` / `16.4.1`.
  - `GHSA-f82v-jwr5-mffw` — **Authorization bypass in Next.js Middleware** — patched in `14.2.25`.
- **Steps to reproduce:** `cp package.json /tmp/x && cd /tmp/x && npm install --package-lock-only && npm audit --omit=dev`.
- **Impact:** the middleware authorization bypass is directly relevant to a CRM whose entire RBAC story is implemented in middleware — an attacker could potentially bypass route protection. The image-optimization RCEs are reachable without authentication if `next/image` is used with user-controlled URLs.
- **What I fixed:** bumped `next` `14.1.0 → 14.2.35` and `eslint-config-next` to match. This is the highest *in-range* patch within the same minor and it closes `GHSA-f82v-jwr5-mffw` (middleware auth bypass, patched `14.2.25`). I verified the build tool-chain still resolves and the type-check and tests still pass.
- **Remaining recommendation:** `14.2.35` is still flagged by `npm audit` because the image-optimization RCEs were only patched on the `15.5.x` / `16.x` lines. **Upgrading to Next.js 16 is a major upgrade and is out of scope for a low-risk fix.** Until that is done, as a mitigation: do not pass user-controlled URLs to `next/image`, and do not deploy on Windows hosts. This is a decision for you to schedule.

#### C3 — `npm install` fails outright: unresolved peer-dependency conflict
- **Location:** `package.json` — `date-fns: "^3.3.1"` together with `date-fns-tz: "^2.0.0"`.
- **Steps to reproduce:** fresh clone, `npm install` → `ERESOLVE`: *"Found: date-fns@3.6.0 … Could not resolve dependency: peer date-fns@"2.x" from date-fns-tz@2.0.1"*. Exit code 1.
- **Impact:** no developer can install, build, test, or deploy without adding `--legacy-peer-deps` or `--force`. That silently installs a `date-fns-tz` that is *not* compatible with the installed `date-fns`, so any timezone handling at runtime is likely to be broken or subtly wrong. `date-fns-tz` is used for exactly the timezone-sensitive CRM date handling the `TEST_PLAN.md` (T1.3) claims to test.
- **Fix:** bumped `date-fns-tz` to `^3.2.0`, which is the release line built for `date-fns` 3.x. Verified: a clean `npm install` with **no** `--legacy-peer-deps` now succeeds and generates a lockfile (exit 0), and `npm ls --depth=0` reports no invalid/missing peers. A regression test asserts the two majors match.

### HIGH

#### H1 — Test suite cannot start: `@vitejs/plugin-react` is imported but never declared
- **Location:** `vitest.config.ts` line 2 (`import react from '@vitejs/plugin-react'`) vs `package.json` `devDependencies`.
- **Steps to reproduce (pre-fix):** `npx vitest run` → the config file itself throws `MODULE_NOT_FOUND: Cannot find module '@vitejs/plugin-react'`; `tsc --noEmit` reports `TS2307` on the same line.
- **Impact:** `pnpm test`, `pnpm test:coverage` and therefore CI are dead on arrival. The `TEST_PLAN.md` claims 12 implemented test categories — none of them can run.
- **Fix:** declared `@vitejs/plugin-react@^4.7.0` (the major that is compatible with the pinned `vitest@^1.3`, which resolves to 1.6.1). Verified: `npx vitest run` now executes.

#### H2 — Test setup file referenced by the config does not exist
- **Location:** `vitest.config.ts` → `setupFiles: ['./tests/setup.ts']`; no `tests/` directory exists.
- **Steps to reproduce (pre-fix):** after resolving H1, `npx vitest run` → *"MISSING DEPENDENCY Cannot find dependency 'jsdom'"* and the missing setup file aborts the run.
- **Impact:** jsdom environment and `@testing-library/jest-dom` matchers are unavailable, so any component test (`README` implies React component tests) would fail for setup reasons, not real reasons.
- **Fix:** added `tests/setup.ts` (imports `@testing-library/jest-dom/vitest`, cleans up RTL between tests) and declared `jsdom@^24.1.3` in `devDependencies` (it is used via `environment: 'jsdom'` but was never declared — it was only reaching the tree transitively). Verified: tests run under jsdom.

#### H3 — `tsconfig.json` has no `target`, so TypeScript compiles as ES5 and rejects modern iteration
- **Location:** `tsconfig.json` `compilerOptions` — no `target` key.
- **Steps to reproduce (pre-fix):** the supplied `tsconfig.json` plus any source that does `for (const x of aSet)` → `error TS2802: Type 'Set<string>' can only be iterated through when using the '--downlevelIteration' flag or with a '--target' of 'es2015' or higher`. `tsc --showConfig` confirms `target: undefined`.
- **Impact:** the type-check / `next build` fails on ordinary modern TypeScript. `Set` iteration, `Map` iteration and spreading are extremely common in this kind of code (dedupe by email, tag sets, CSV de-duplication), so this would surface as an apparently endless stream of confusing type errors. It also causes the compiler to emit ES5-targeted assumptions that are wrong for a Next.js 14 / Node 20 project.
- **Fix:** added `"target": "ES2022"`. Verified: `npx tsc --noEmit` exits 0 with no errors on the config + test sources.

#### H4 — No `.gitignore`: secrets, build output and dependencies are committable
- **Location:** repository root.
- **Verified by:** ran (`ls -a` shows no `.gitignore`; `git status` would list anything placed there).
- **Impact:** a `.env.local` containing `DATABASE_URL`, `NEXTAUTH_SECRET`, `META_APP_SECRET`, `AI_API_KEY` would be committed by a routine `git add .`, permanently leaking credentials into history. `node_modules/` and `.next/` would also bloat the repo.
- **Fix:** added `.gitignore` covering `.env*`, `node_modules/`, `.next/`, `coverage/`, `playwright-report/`, `*.tsbuildinfo`, logs and OS files. Note `.env.example` is *not* ignored, so the template can be committed.

### MEDIUM

#### M1 — Security headers are incomplete; `X-Powered-By` is advertised
- **Location:** `next.config.js` `headers()`.
- **Verified by:** ran (`require('./next.config.js').headers()` inspected; the header set was exactly three keys).
- **Impact:** only `X-Frame-Options`, `X-Content-Type-Options` and `Referrer-Policy` were sent. Missing: `Strict-Transport-Security` (no HTTPS enforcement), `Permissions-Policy` (camera/mic/geo left enabled for embedded third-party frames), and there is no `Content-Security-Policy` at all — the single most valuable header for containing an XSS in a CRM full of user-supplied notes and CSV imports. `X-Powered-By: Next.js` is also sent by default, which is free reconnaissance.
- **Fix:** added `Strict-Transport-Security` (2 years, includeSubDomains), `Permissions-Policy` (deny camera/microphone/geolocation), `X-DNS-Prefetch-Control: off`, and `poweredByHeader: false`.
- **Recommendation (not applied):** add a CSP. It was deliberately *not* added because a wrong CSP breaks a working app, and I cannot see the app's asset/inline-style usage to write a correct one. Once the source is available, add a nonce- or hash-based `script-src` and `style-src`, ship it in report-only mode first, then enforce. Also review whether `X-Frame-Options: DENY` (rather than `frame-ancestors`) is compatible with any embedding you intend.

#### M2 — Deprecated `images.domains` configuration
- **Location:** `next.config.js` `images.domains`.
- **Verified by:** ran. This emits a deprecation warning and is removed in newer Next.js releases; also, `domains` allows *any* path on those hosts, whereas `remotePatterns` lets you constrain protocol/host/path.
- **Impact:** next/image optimization would break on upgrade; the loose pattern is a mild SSRF/image-proxy abuse surface — directly relevant given the image-optimization RCEs in C2.
- **Fix:** migrated to `images.remotePatterns` with explicit `https` + hostname entries.

#### M3 — Nineteen known-vulnerable production dependencies beyond Next.js
- **Location:** `package.json` dependency ranges.
- **Verified by:** ran. `npm audit --omit=dev` after the Next.js bump still reports 12 production vulnerabilities: `@ai-sdk/*` (uncontrolled resource consumption in `@ai-sdk/provider-utils`, plus a file-type whitelist bypass in `ai`), `jsondiffpatch` (XSS + prototype pollution, via `ai`), `openai`, `postcss` (XSS via unescaped `</style>`, arbitrary file read via `sourceMappingURL`), and `zod` (memory exhaustion on oversized constrained collections — relevant because Zod is the input validation layer).
- **Steps to reproduce:** `npm audit --omit=dev`.
- **Impact:** individually moderate; collectively they enlarge attack surface on the input-validation (`zod`), CSS-processing (`postcss`) and AI-proxy (`ai`/`openai`) paths.
- **Recommendation (not applied):** upgrading `ai` (3 → 7), `zod` (3 → 4), `openai` and `postcss` are **major** version bumps with breaking API changes across the codebase. Fixing them blind, without the source, would be reckless. Schedule these as a deliberate dependency-upgrade task. Full dev-dependency set (29 total, incl. `vitest`/`vite`/`tinypool` criticals) is dev-only and lower priority, but should be raised too.

#### M4 — Docker Compose uses the obsolete `version:` key and pins a hardcoded DB password
- **Location:** `docker-compose.yml` line 1 (`version: '3.8'`); `POSTGRES_PASSWORD: crm_password`.
- **Verified by:** read only — **Docker is not installed in this sandbox**, so `docker compose config` could not be run. Please treat this as a code-read finding.
- **Impact:** Compose V2 ignores and warns on the `version` key. The literal password is fine for a local throwaway DB but the same file is referenced by the README's production instructions (`docker-compose.yml -f docker-compose.prod.yml`), which invites reusing it in a real deployment.
- **Recommendation (not applied):** drop the `version` key; move credentials to an `.env` file (`POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?required}`) and document that production must override it. Also note Redis is provisioned with no auth and no worker in the repo uses it — confirm whether it is needed.

#### M5 — `package.json` script refers to a seed file that does not exist
- **Location:** `package.json` → `"db:seed": "tsx prisma/seed.ts"`, but `prisma/` is absent.
- **Verified by:** read (and the build cannot resolve it).
- **Impact:** the documented onboarding path (`pnpm db:seed`) fails; demo credentials in the README cannot be created; any E2E test that depends on seeded users will fail.
- **Recommendation:** ship `prisma/seed.ts` along with the rest of the source (see C1). Until then remove or clearly mark the script.

### LOW

#### L1 — No ESLint configuration, so `pnpm lint` cannot run
- **Location:** repository root (no `.eslintrc*` / `eslint.config.*`).
- **Verified by:** ran — `npx next lint` crashes (also because of the missing pages directory).
- **Impact:** `next lint` prompts interactively / fails; lint never gates CI. `eslint-config-next` is declared but never wired to a config file.
- **Recommendation:** add `.eslintrc.json` with `{ "extends": "next/core-web-vitals" }`. Not applied because, with no source files, the first lint run would produce noise I cannot triage.

#### L2 — No lockfile was committed
- **Location:** repository root.
- **Verified by:** read (no `package-lock.json` / `pnpm-lock.yaml` in the tree).
- **Impact:** non-reproducible installs; a compromised or yanked transitive version can silently enter builds. All ranges are caret (`^`), so drift is guaranteed.
- **Fix:** I generated a `package-lock.json` and committed it to this branch as a starting point — but see the caveat in §4: it was generated from the *attachment* `package.json`, and should be regenerated from the real manifest once the source lands.

#### L3 — README deployment instructions are internally inconsistent
- **Location:** `README.md` → "Prerequisites: pnpm (recommended) or npm"; "Installation: `pnpm install`"; but there is no `pnpm-lock.yaml` and `npm` is equally blessed.
- **Impact:** two developers can end up with different dependency trees and different `node_modules` layouts.
- **Recommendation:** pick one package manager, commit its lockfile, and document `packageManager` in `package.json`.

#### L4 — Planning documents overstate completion relative to the repository
- **Location:** `PHASE_SUMMARY.md` ("Status: COMPLETE", "Ready for Production", "~14,400 lines", "Go to Deploy"); `TEST_PLAN.md` ("Status: ✅ Implemented" on all twelve categories).
- **Verified by:** ran — none of those files or directories exist.
- **Impact:** a reader, or an automated pipeline that trusts these documents, would conclude the product is release-ready. That mismatch is itself a release risk and it made this audit's "run the existing tests" instruction impossible to satisfy.
- **Recommendation:** once the source is committed, regenerate these status documents from real CI output rather than hand-editing them.

---

## 4. Changes made

All changes are on branch `arena/da4c33d6-tabz-crm`. Nothing was pushed to `main`; nothing was deployed; no production data or real external service was touched.

| # | File | Change | Why |
|---|------|--------|-----|
| 1 | `tsconfig.json` | Added `"target": "ES2022"` | Fixes H3 (TS2802 on iterables) |
| 2 | `package.json` | `date-fns-tz` `^2.0.0 → ^3.2.0` | Fixes C3 (install `ERESOLVE`) |
| 3 | `package.json` | Added `@vitejs/plugin-react@^4.7.0`, `jsdom@^24.1.3` | Fixes H1, H2 (test suite won't start) |
| 4 | `package.json` | Added `"typecheck": "tsc --noEmit"` script | Makes the type-check runnable in CI |
| 5 | `package.json` | `next` `14.1.0 → 14.2.35`; `eslint-config-next` matched | Partial mitigation of C2 (closes middleware auth-bypass CVE) |
| 6 | `next.config.js` | `poweredByHeader: false`; HSTS; `Permissions-Policy`; `X-DNS-Prefetch-Control`; `images.domains` → `images.remotePatterns` | M1, M2 |
| 7 | `tests/setup.ts` | **New** — RTL cleanup + jest-dom matchers | Fixes H2 |
| 8 | `.gitignore` | **New** — env, build, deps, logs | Fixes H4 |
| 9 | `.env.example` | **New** — documented, empty-by-default template | Supports safe setup; complements `.gitignore` |
| 10 | `tests/config.test.ts` | **New** — 7 regression tests covering the config fixes | Locks in fixes 1, 2, 3, 5, 6, 7 |
| 11 | `package-lock.json` | **New** — generated lockfile | Fixes L2 (with caveat below) |
| 12 | supplied config/docs | Restored the 11 attached files into the repo | So the branch actually contains what was audited |

**One deliberate deviation from "work only on a new branch":** a new branch could not be created because there is nothing on `main` to branch *from* meaningfully — `main` contains only `LICENSE` and a one-line `README.md`. I therefore worked on the session branch `arena/da4c33d6-tabz-crm`, which is the branch Arena tracks for this session, and wrote the report here as instructed. `main` was not modified, merged into, or pushed to.

### Test results before and after

| Check | Before | After |
|---|---|---|
| `npm install` | **FAIL** — `ERESOLVE` (date-fns peer conflict), exit 1 | **PASS** — exit 0, clean lockfile, no invalid peers |
| `npx vitest run` | **FAIL** — `MODULE_NOT_FOUND @vitejs/plugin-react`; then `MISSING DEPENDENCY jsdom`; then missing `tests/setup.ts` | **PASS** — 7/7 tests, 1 file |
| `npx tsc --noEmit` | **FAIL** — `TS2307` on vitest config; `TS2802` on modern iteration with the supplied tsconfig | **PASS** — exit 0 |
| `npx next build` | **FAIL** — no `app/`/`pages/` directory | **FAIL** — unchanged; source still absent (C1) |
| `npx next dev` | **FAIL** — same | **FAIL** — unchanged (C1) |
| `npx next lint` | **FAIL** — crashes | **FAIL** — unchanged (L1) |
| `npm audit --omit=dev` | 12 production vulns incl. `next` **critical** | 12 production vulns; `next` still flagged but middleware auth-bypass CVE now patched at `14.2.35` (full fix needs Next 16 — C2) |

**Negative control (proving the new tests are not vacuous):** I copied the test file and configs into a scratch directory, restored the **original, unfixed** `tsconfig.json`, `next.config.js` and `package.json`, and ran the suite. Result: **6 of 7 tests failed** with exactly the expected assertions (`expected undefined not to be undefined` for `target`; `expected undefined to be false` for `poweredByHeader`; `expected [lh3.googleusercontent.com, …] to be undefined` for `domains`; `expected 2 to be 3` for the date-fns majors). Against the fixed files all 7 pass. The tests genuinely detect the defects they claim to.

---

## 5. Not tested, assumptions, and what to review manually

### 5.1 Not tested, and why

| Area | Why it could not be tested |
|---|---|
| **Every page, form, button, modal, filter, sort, pagination** | No UI source exists in the repo. |
| **Every API endpoint, incl. status codes and payloads** | No route handlers exist. |
| **Auth: signup, login, logout, password reset, session expiry** | No auth code, no `middleware.ts`, no NextAuth route. |
| **Permissions / cross-tenant access (the IDOR checks)** | Cannot attempt URL/ID tampering without routes. Cannot confirm RBAC is enforced server-side rather than only in the UI. |
| **Injection, XSS, CSRF, file-upload, rate limiting, CORS** | No code to inspect or attack. (Dependency-level CVE findings in §3 are the only security results that are verified.) |
| **Data integrity: cascades, orphans, transactions, rounding, currency, timezones** | No Prisma schema, no migrations, no queries. |
| **Dashboard/report totals vs underlying records** | Nothing to compute or compare. |
| **Load/performance, N+1, indexes, bundle size, memory leaks** | Nothing to run. |
| **Responsive/a11y/keyboard/dark-mode** | Nothing to render. |
| **Playwright E2E** | `playwright.config.ts` is not present (only the `test:e2e` script) and `@playwright/test` browsers are not installed here. |
| **Database-backed tests, Prisma generate/migrate/seed** | No `prisma/` directory; and Postgres is not reachable in this sandbox (Docker unavailable). |
| **`docker-compose.yml`** | Docker is not installed in the sandbox. Read-only review (M4). |
| **Meta Ads / AI integrations** | No code; no credentials; and per the fixing rules I must not contact real external services anyway. |
| **Backup/restore (T12)** | No database, no backup tooling. |

### 5.2 Assumptions I made

1. **The attached files are the real, current project configuration.** I treated them as the intended `main`-branch state and restored them into the branch. If they are stale, findings C3/H1/H2/H3/M1/M2 and the resulting fixes apply to those files, not necessarily to your working copy.
2. **A Next.js 14 App Router layout is intended**, per `README.md` (`src/app/`), which is why `next.config.js` `images`, `experimental.serverActions` and the `@/*` → `./src/*` path alias are treated as live configuration.
3. **The missing source simply was not committed** rather than the project being abandoned. I therefore did not attempt to "reconstruct" the CRM — inventing 14,000 lines of application code and then auditing my own invention would be worthless to you.
4. **`pnpm` vs `npm`:** I used `npm` because no pnpm lockfile exists and it was available in the sandbox. Findings apply equally to pnpm, though pnpm is stricter about peer dependencies and would likely fail even harder on C3.
5. **Node 22 / npm 10** in the sandbox vs Node 20+ in the README — behaviour of these specific fixes does not depend on that difference.
6. **Semver ranges were respected.** I bumped only within-major where a patch existed (`next` 14.1 → 14.2.35) and chose the matching major for `date-fns-tz` (3.x) and `@vitejs/plugin-react` (4.x, to match `vitest` 1.x). I did not force major upgrades of `ai`, `zod`, `openai` or `postcss`.
7. **`package-lock.json` is provisional** — generated from the attachment `package.json`. Regenerate it once the real manifest is in place (L2).

### 5.3 What you should review manually

1. **Where is the source?** Highest priority. Check whether the code lives in a different repo, a private fork, or was never pushed. Everything else in this audit is downstream of that answer.
2. **The `next` upgrade.** Confirm you are comfortable with `14.2.35`, then plan the **Next.js 16** upgrade — it is required to clear the two unauthenticated image-optimization RCEs (C2). Until then, audit every `next/image` usage for user-controlled `src`.
3. **CSP.** Decide the policy once you can see the asset graph (M1). Ship report-only first.
4. **Dependency major upgrades** (`ai`, `openai`, `zod`, `postcss`) — needs the source; schedule deliberately (M3).
5. **Compose credentials** and whether Redis is actually used (M4).
6. **The status claims** in `PHASE_SUMMARY.md` / `TEST_PLAN.md` — rewrite them from real CI output (L4).

### 5.4 What remains unchecked on the original audit checklist

Everything in §2.1, §2.2 and §2.3, plus review areas 1, 2, 3, 5, 6, 7 and 8 from your brief. That is the large majority of the ~200 checks requested. They remain unchecked **only** because the source code is missing — not because of capacity. The moment the application is committed, this checklist can be executed against it; the coverage table above is already structured for that second pass.

---

## 6. Final readiness statement

**Not ready for real users.** The repository does not contain the application, so it cannot be installed, built, started, or tested, and none of its advertised CRM, authentication, permission or data-integrity behaviour can be confirmed. Of the configuration that *was* supplied, four defects blocked a first run and are now fixed and covered by tests; a fifth (the production `next` CVEs) is partially mitigated and needs a scheduled major upgrade.

**Verified by running:** dependency install, lockfile generation, dependency vulnerability scan (production and full), the test suite (before and after, plus a negative control), the TypeScript type-check, the Next.js build, the Next.js dev server, the Tailwind build, and the `next.config.js` header evaluation.

**Verified by reading only:** `docker-compose.yml` (Docker unavailable), the planning documents, and the gaps in the repository tree.
