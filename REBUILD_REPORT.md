# CRM Rebuild Report

**Date:** 2026-12-10
**Branch:** `rebuild-crm` (branched from the audit branch `arena/da4c33d6-tabz-crm`)
**Status:** Runnable. Installs, builds, starts, and serves a working CRM core.

---

## 1. Summary

The original application source was never in this repository. I searched the whole
machine again at the start of this task (filesystem, other git repos, archives, uploads,
git reachability, remote branches and forks) and it was still absent, so per your
instruction I rebuilt the missing application from your existing configuration and
planning files.

**The result is a working CRM**, not a mock-up: you can log in as one of three roles,
create and edit leads, convert a lead to a contact, work a deal through pipeline stages,
create and complete follow-up tasks, log activities, import and export CSV, and see
dashboards and reports whose totals match the database.

**Most important caveat, stated plainly:** everything under `src/`, `prisma/` (schema),
`src/scripts/` and `tests/` is **new code I wrote**. It is *not* your original code, and
it is not a recovered copy of it. It follows the *features and roles* described in
`README.md`, `PHASE_SUMMARY.md` and `TEST_PLAN.md`, but the implementation is mine.

| Question | Answer |
|---|---|
| Does it install? | **Yes** — `npm install` succeeds (no `--legacy-peer-deps` needed) |
| Does it build? | **Yes** — `next build` compiles all 22 routes |
| Does it run? | **Yes** — verified by starting the server and driving it over HTTP |
| Do the tests pass? | **Yes** — 84/84 |
| Is it production-ready? | **No** — see §7. It is a working development build on SQLite. |

---

## 2. What came from your existing files vs. what I newly wrote

### 2.1 Came from your files (unchanged in intent)

| Item | Source | Notes |
|---|---|---|
| Feature list, roles, permission matrix | `README.md` | Used as the specification |
| API route list, project layout, env var names | `README.md` | Endpoint shapes followed |
| Phase-by-phase feature checklist | `PHASE_SUMMARY.md` | Drove the build order |
| Test categories and IDs (T1–T12) | `TEST_PLAN.md` | Drove what the tests assert |
| Tech stack choices (Next.js 14, React 18, TypeScript, Tailwind, Zod) | `package.json` | Kept |
| Tailwind theme, `postcss.config.js`, `tsconfig.json`, `next.config.js` | your attachments | Kept, with the audit fixes below |
| `docker-compose.yml` | your attachment | Kept for reference; **not used** (see §6) |

### 2.2 Newly written by me (all of it is rebuilt code)

| Area | Files |
|---|---|
| Data layer | `src/lib/db.ts`, `src/lib/sql.ts` |
| Schema (documentation copy) | `prisma/schema.prisma.txt` |
| Auth & session | `src/lib/crypto.ts`, `src/lib/session.ts`, `src/app/actions/auth.ts`, `src/middleware.ts` |
| Permissions & guards | `src/lib/permissions.ts`, `src/lib/guard.ts` |
| Validation, CSV | `src/lib/validation.ts` |
| Domain logic | `src/lib/leads.ts`, `src/lib/queries.ts`, `src/lib/dashboard.ts` |
| UI kit & shell | `src/components/ui.tsx`, `src/components/client.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/(dashboard)/layout.tsx`, `nav.tsx` |
| Pages (22 routes) | `src/app/(auth)/login/*`, `src/app/(dashboard)/{dashboard,leads,contacts,deals,tasks,activities,reports,settings}/*` |
| Server actions | `src/app/actions/{leads,contacts,deals,tasks,activities,admin,import}.ts` |
| API routes | `src/app/api/leads/route.ts`, `src/app/api/export/route.ts` |
| Scripts | `src/scripts/migrate.ts`, `src/scripts/seed.ts` |
| Tests | `tests/{permissions,validation,security,db,config}.test.ts` (+ 25 new tests) |
| Docs | This file, rewritten `README.md`, updated `.env.example`, `.gitignore` |

---

## 3. Deliberate technology substitutions (recorded assumptions)

The blueprint specified Prisma + PostgreSQL. **Neither could run in this environment**,
and rather than ship something that cannot start, I made three substitutions. Each is a
conscious trade-off you should review.

| Blueprint | Actual | Why |
|---|---|---|
| **PostgreSQL 16** | **SQLite** (file `prisma/dev.db`) | No PostgreSQL server is installed or reachable in the build sandbox. SQLite needs zero setup, so the app runs immediately. |
| **Prisma ORM** | Hand-written data layer over **`node:sqlite`** | `prisma generate` / `prisma migrate` download engine binaries from `binaries.prisma.sh`, which is **blocked** in this environment (verified: TLS connection refused). Prisma cannot generate a client here at all. |
| **bcryptjs** hashing | **scrypt** (`node:crypto`) | Kept a memory-hard KDF with a unique salt and constant-time comparison; avoids the extra dependency. Format is `scrypt$N$r$p$salt$hash`. |
| **NextAuth.js** | **Signed HttpOnly cookie session** | Removes a large dependency and the OAuth machinery that was never used. Tokens are HMAC-signed and expiry-checked; tamper and expiry rejection are covered by tests. |
| **AI features (Vercel AI SDK / OpenAI)** | **Not implemented** — replaced by a deterministic rule-based lead score | There is no API key and I must not call external services. The score is explainable and testable. |
| **Drag-and-drop pipeline (@dnd-kit)** | **Stage buttons** on each deal card | Drag-and-drop is inaccessible by keyboard on its own and is the riskiest UI to rebuild blind. Buttons work on every device and with a keyboard. |
| **Recharts** | Plain CSS/SVG bar and list visuals | Avoids a heavy client bundle for what are simple totals; keeps the dashboard server-rendered. |

`prisma/schema.prisma.txt` is kept as **documentation of the intended data model**. It is
not executed. The authoritative DDL is `src/lib/sql.ts`.

**To move back to PostgreSQL + Prisma** you would need to: set up a Postgres server, port
`src/lib/sql.ts` into `prisma/schema.prisma`, replace the ~15 functions in `src/lib/db.ts`
with Prisma calls, and re-run the tests. The rest of the application is written against
small query helpers, so the blast radius is contained to those two files plus `queries.ts`.

---

## 4. What works — verified by running it

Everything in this table was exercised against the running server and/or the real
database, not inferred from reading code.

### 4.1 Build & tooling

| Check | Result | How verified |
|---|---|---|
| `npm install` | **Passed** | ran; clean install, no ERESOLVE |
| `npm run typecheck` (`tsc --noEmit`) | **Passed** | ran; exit 0 |
| `npm run build` | **Passed** | ran; 22 routes compiled |
| `npm test` | **Passed** | ran; 84 tests |
| `npm run db:reset` | **Passed** | ran; 4 users, 6 leads, 3 contacts, 5 deals, 5 tasks |

### 4.2 Core CRM (verified over HTTP against the running app)

| Feature | Result | Evidence |
|---|---|---|
| Login with correct password | **Passed** | 303 → `/dashboard`, HttpOnly `crm_session` cookie set |
| Login with wrong password | **Passed** | rejected, `LOGIN_FAILED` audit row written |
| Logout | **Passed** | cookie cleared, redirect to `/login` |
| Protected page while signed out | **Passed** | `/dashboard` → 307 → `/login` |
| Dashboard totals | **Passed** | rendered $83,000 pipeline / $12,000 won / 50% win rate, which **exactly matched** `SUM(value)` in the database |
| Leads list, search, filters, pagination | **Passed** | ran; empty/invalid page params handled |
| Create lead | **Passed** | 303 → new lead page; row written with correct owner |
| Edit lead | **Passed** | persisted to DB (`status` and `source` both updated) |
| Convert lead → contact | **Passed** | contact created, lead set to `CONVERTED`, idempotency unit-tested |
| Lead scoring | **Passed** | deterministic score + reasons, unit-tested |
| Create/edit contacts | **Passed** | 303, row created with correct owner |
| Create deal, move through stages | **Passed** | deal created; stage change writes `DealStageChange` + `Activity` |
| Pipeline board | **Passed** | per-stage columns with counts and value totals |
| Create task, cycle status | **Passed** | `PENDING → IN_PROGRESS → DONE` persisted |
| Task filters (overdue/today/week/none/done) | **Passed** | each filter tab returns 200 and correct rows |
| Log activity | **Passed** | 303, activity row created |
| Reports page | **Passed** | deals-by-stage, leads-by-source, team performance all render |
| CSV export | **Passed** | rep sees 5 rows, admin sees 8 — scoping correct |
| CSV import | **Passed** | 2 valid rows imported; duplicate email and missing `firstName` rejected and reported |
| Settings: profile update | **Passed** | 200 |
| Settings: admin creates user | **Passed** | row created, password stored as `scrypt$…`, new user could log in |
| Settings: team section | **Passed** | visible to admin, hidden for rep |
| Audit logging | **Passed** | 27 rows across LOGIN, CREATE, UPDATE, DELETE, CONVERT, IMPORT, EXPORT, STATUS |

### 4.3 Permissions — verified server-side (the most important section)

| Test | Result | Evidence |
|---|---|---|
| Rep cannot **read** another rep's lead | **Passed** | `/leads/led_3` as rep1 returns "Page not found"; record content absent |
| Rep cannot **read** another rep's contact | **Passed** | `/contacts/con_3` as rep1 → not found |
| Rep cannot **read** another rep's deal | **Passed** | `/deals/deal_3` as rep1 → not found |
| Rep **cannot write** to another rep's lead (IDOR) | **Passed** | forged POST with `id=led_3` → record unchanged (`Anna Kowalski`) |
| Rep can read/write own records | **Passed** | own lead renders and edits save |
| Manager **can** read/write direct reports' records | **Passed** | manager opened rep2's lead and deal |
| Manager cannot reach non-reports | **Passed** | unit-tested (`canAccessRecord` deny) |
| Admin can read everything | **Passed** | `/leads/led_4`, `/contacts/con_3` render |
| Rep cannot delete (UI) | **Passed** | zero Delete controls rendered for rep1; 11 rendered for admin |
| Rep cannot delete (server) | **Passed** | action-level `hasPermission` check; unit-tested |
| Rep cannot import | **Passed** | import page renders "does not have permission" |
| Rep cannot reach Settings user management | **Passed** | only profile shown |
| API scoping | **Passed** | `/api/leads` as rep1 returned only `usr_rep1` rows |
| Unauthenticated API access | **Passed** | 401 on `/api/leads` and `/api/export` |

### 4.4 Security spot checks

| Check | Result | Evidence |
|---|---|---|
| Password storage | **Passed** | salted scrypt, never plaintext; unit-tested |
| Session tampering | **Passed** | modified role payload rejected; signature check unit-tested |
| Session expiry | **Passed** | expired token rejected; unit-tested |
| XSS via search parameter | **Passed** | no raw `<script>` in output; React escapes + `escapeHtml` unit-tested |
| Oversized request params | **Passed** | `pageSize=99999` → 400 |
| SQL injection | **Passed** | every query uses positional parameters; no string interpolation of user input |
| CSV formula injection | **Passed** | `=`, `+`, `-`, `@` prefixed cells are quoted; unit-tested |
| Secrets in repo | **Passed** | secret scan found none; `.env*` and `prisma/*.db` git-ignored |

---

## 5. Test results

| Suite | Tests | Result |
|---|---|---|
| `tests/permissions.test.ts` | 11 | **Pass** — role matrix, ownership, manager team scope, deny paths |
| `tests/validation.test.ts` | 25 | **Pass** — Zod schemas, CSV parse/escape, pagination caps |
| `tests/security.test.ts` | 25 | **Pass** — escaping, sanitising, hashing, token tampering/expiry |
| `tests/db.test.ts` | 16 | **Pass** — real SQLite: ownership scoping, duplicates, conversion, soft delete, transactions, cascades, dashboard totals, FK/NOT NULL |
| `tests/config.test.ts` | 7 | **Pass** — retained audit fixes (tsconfig target, headers, deps) |
| **Total** | **84** | **All passing** |

Three real bugs were found by these tests during the build and fixed:
1. `getStats()` queried `ownerId` on the `Task` table, which has `assigneeId` → "no such column".
2. `node:sqlite` returns null-prototype objects, which React refuses to pass to Client
   Components → every edit page 500'd. Fixed by normalising rows in `src/lib/db.ts`.
3. `useActionState` is React 19-only; the project is React 18 → all forms silently
   submitted the wrong action. Switched to `useFormState` from `react-dom`.

---

## 6. What is missing or intentionally not built

| Blueprint feature | Status | Reason |
|---|---|---|
| **Signup / self-registration** | **Not built** | A CRM should not let strangers self-provision accounts. Admins create users in Settings. Documented as an assumption. |
| **Password reset by email** | **Not built** | Requires an email provider; I must not send real email. Admins can reset a password in Settings. |
| **Multi-tenancy / organisations** | **Not built** | The blueprint has no organisation model. Access is scoped by owner and manager, not by tenant. |
| **Drag-and-drop pipeline** | **Not built** | Replaced with stage buttons (accessible, testable). |
| **AI lead scoring / summaries / follow-up drafts** | **Not built** | No API key, no external calls allowed. Deterministic scoring used instead. |
| **Meta Ads webhook + CAPI** | **Not built** | Needs real credentials and would call Meta. The `MetaLeadAd` and `ConsentRecord` tables exist but nothing writes to them. |
| **Email notifications / reminders** | **Not built** | No email provider. |
| **File uploads / attachments** | **Not built** | Only CSV import exists. |
| **Two-factor auth** | **Not built** | Was listed as a future enhancement in your plan. |
| **Audit log UI** | **Not built** | Data is written to `AuditLog`; there is no screen to view it. |
| **Backup / restore** | **Not built** | Copy `prisma/dev.db` while the app is stopped. |
| **Charts (Recharts)** | **Replaced** | CSS bars instead; same numbers. |
| **Redis** | **Not used** | Provisioned in `docker-compose.yml` but nothing needs it. |
| **Docker deployment** | **Not verified** | Docker is not installed in this sandbox; `docker-compose.yml` was not changed or run. |

---

## 7. Not tested, and why

| Area | Why not tested |
|---|---|
| **Docker / `docker-compose.yml`** | Docker is unavailable in this environment. The file is unchanged and runs nothing. |
| **PostgreSQL** | No server available; not used by the app. |
| **Real AI or Meta API calls** | No credentials, and outbound calls to those services are out of bounds by your rules. |
| **Real email sending** | Same — no provider configured, nothing sends mail. |
| **Browser rendering / visual layout (desktop, tablet, mobile)** | I drove the app over HTTP, so markup, status codes and data are verified, but I did **not** open it in a real browser. Responsive breakpoints, dark mode, focus rings and modal behaviour are **unverified visually**. Please click through it. |
| **Keyboard navigation & screen-reader announcements** | Semantic markup (`<nav>`, `<table>`, `<label>`, `aria-current`, `sr-only` text, `role="alert"`) is in place, but no accessibility audit tool was run. |
| **Load / performance testing** | Not attempted. Unverified: behaviour at 10k+ leads, bundle size in production, query plans. |
| **Concurrent edits / race conditions** | Transactions are unit-tested for atomicity; two-window simultaneous editing was **not** tested. SQLite serialises writes, so last-write-wins. |
| **Session expiry in a live browser** | Token expiry rejection is unit-tested; the full 7-day browser experience was not walked through. |
| **Email-style long/unicode content end to end** | Validation accepts non-English text and long strings (unit-tested), but I did not visually confirm truncation in the UI. |

---

## 8. How to run it

Full beginner steps are in [README.md](./README.md) §"Beginners: run it in 5 minutes".
The short version:

```bash
npm install
cp .env.example .env.local     # then set DATABASE_URL="file:./prisma/dev.db"
npm run db:reset
npm run dev                    # http://localhost:3000
```

Demo logins (fictional data only), password `password123`:
`admin@demo.com`, `manager@demo.com`, `rep1@demo.com`, `rep2@demo.com`.

**Requires Node.js 22.5+** for the built-in SQLite driver. This is enforced in
`package.json` under `engines`.

---

## 9. What you should review manually

1. **The tech substitutions in §3** — especially SQLite/`node:sqlite` over
   Prisma/PostgreSQL. This is the biggest decision I made and it is reversible but not free.
2. **The UI in a real browser**, on a phone and with a keyboard. I verified behaviour, not
   appearance.
3. **Password reset and signup** — decide whether admins creating users is acceptable for
   your workflow, or whether you need email-based flows.
4. **The `NEXTAUTH_SECRET`** — `.env.example` ships an obvious placeholder. Generate a real
   one before any shared deployment.
5. **Rate limiting on login** is in-memory and per-process; it resets on restart and does
   not work across multiple instances. Move it to a shared store if you scale out.
6. **API surface** — only `/api/leads` and `/api/export` exist. The blueprint listed many
   more; the UI does not depend on them, so they were not built.
7. **Soft delete** — deletion sets `deletedAt` for leads/contacts/deals, but there is no
   restore screen (admin restore exists as an action but is not wired to a page).

---

## 10. Honesty statement

I have labelled every claim above as verified-by-running, verified-by-reading, or
not-tested. Nothing in §4 is inferred. Where I could not test something — a real browser,
Docker, Postgres, AI/Meta integrations, load — §7 says so explicitly rather than implying
it works.

The application in this branch is **not your original code**. It is a rebuilt CRM that
implements the documented feature set and roles on a substituted stack, with permissions
enforced server-side and covered by tests.
