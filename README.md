# CRM — Customer Relationship Management

A working CRM for leads, contacts, deals (pipeline), follow-up tasks, activities,
dashboards and reports, with three user roles and server-enforced permissions.

> **Important:** the application code in this repository was **rebuilt** because the
> original source was never committed. See [REBUILD_REPORT.md](./REBUILD_REPORT.md)
> for exactly what is new and what came from the original planning documents.

---

## Beginners: run it in 5 minutes

You need **Node.js 22.5 or newer** (it provides the built-in SQLite driver).
Check with `node -v`. You do **not** need Postgres, Docker, or any account.

```bash
# 1. Install dependencies
npm install

# 2. Create your local config file
cp .env.example .env.local

#    Open .env.local and set DATABASE_URL to:
#    DATABASE_URL="file:./prisma/dev.db"
#    (NEXTAUTH_SECRET can stay as-is for local use)

# 3. Create the database and load demo data
npm run db:reset

# 4. Start the app
npm run dev
```

Open <http://localhost:3000>. You will be sent to the login page.

### Sign in with a demo account

All demo accounts use the password **`password123`**. All data is fictional.

| Role | Email | What they can do |
|------|-------|------------------|
| Admin | `admin@demo.com` | Everything, plus team management in Settings |
| Manager | `manager@demo.com` | Read/write their own + their reps' records, import/export |
| Sales rep | `rep1@demo.com` | Read/write only their own records |
| Sales rep | `rep2@demo.com` | Read/write only their own records |

Try opening a lead that belongs to the other rep while signed in as `rep1` — you will
get "Page not found", because permissions are enforced on the server.

### Stop the app

Press `Ctrl+C` in the terminal where it is running.

---

## Everyday commands

| Command | What it does |
|---------|--------------|
| `npm run dev` | Start the app on <http://localhost:3000> (hot reload) |
| `npm run build` | Build for production |
| `npm start` | Run the production build |
| `npm test` | Run the test suite |
| `npm run typecheck` | Check TypeScript types |
| `npm run db:reset` | **Wipe** the database and reload demo data |
| `npm run db:migrate` | Create the tables without wiping data |
| `npm run db:seed` | Reload demo data only |

> `npm run db:reset` deletes all local data. Never run it against data you care about.

---

## What is in the app

- **Login / logout** with hashed passwords and a signed, HttpOnly session cookie.
- **Dashboard** — pipeline value, won revenue, win rate, overdue tasks, recent deals,
  lead sources and an activity feed.
- **Leads** — create, edit, view, soft-delete, search, filter by status/source, paginate,
  convert to contact, automatic lead scoring, CSV import.
- **Contacts** — create, edit, view, link to company and originating lead.
- **Deals** — pipeline board with per-stage totals; move a deal between stages
  (stage history is recorded).
- **Tasks** — follow-up tasks with priority and due date; filters for
  overdue / today / this week / no date / done; one-click status cycling.
- **Activities** — log a call, email, note or meeting against a lead.
- **Reports** — deals by stage, leads by source, team performance.
- **Settings** — your profile; admins can add and edit team members.
- **CSV export** — `/api/export?entityType=leads` or `contacts`, scoped to what you may see.
- **JSON API** — `GET/POST /api/leads`.

### Roles and permissions

Enforced **server-side** in every page, server action and API route — not just hidden in
the UI.

| Capability | Admin | Manager | Sales rep |
|---|---|---|---|
| Read own records | ✅ | ✅ | ✅ |
| Read team records | ✅ (all) | ✅ (direct reports) | ❌ |
| Create records | ✅ | ✅ | ✅ |
| Update records | ✅ (all) | ✅ (own + team) | ✅ (own) |
| Delete records | ✅ | ❌ | ❌ |
| Import CSV | ✅ | ✅ | ❌ |
| Export CSV | ✅ | ✅ | ✅ (own) |
| Settings / user management | ✅ | ❌ | ❌ |

---

## Configuration

Copy `.env.example` to `.env.local`. Never commit `.env.local`.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | SQLite file path, e.g. `file:./prisma/dev.db` |
| `NEXTAUTH_SECRET` | yes | Key used to sign session cookies — change it for real use |
| `NEXTAUTH_URL` | no | Base URL, e.g. `http://localhost:3000` |

Generate a strong secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Changing `NEXTAUTH_SECRET` signs everyone out.

---

## Project layout

```
prisma/
  schema.prisma.txt   Data model as documentation (Prisma is not used at runtime)
  dev.db              Your local database (git-ignored, created by db:reset)
src/
  app/
    (auth)/login/     Login page
    (dashboard)/      All signed-in screens
    actions/          Server actions (create/update/delete + permission checks)
    api/              JSON + CSV endpoints
  components/         Shared UI
  lib/                db, auth, permissions, validation, queries
  scripts/            migrate.ts, seed.ts
  middleware.ts       Redirects signed-out users to /login
tests/                Vitest unit + integration tests
```

## How data access works

- **`src/lib/db.ts`** — thin data layer over Node's built-in `node:sqlite`.
- **`src/lib/sql.ts`** — the schema actually created at runtime.
- **`src/lib/guard.ts`** — `requireUser`, `requireRole`, record-level access checks,
  and audit logging. Every mutation goes through it.

## Testing

```bash
npm test
```

84 tests cover permission rules, input validation, CSV parsing and injection escaping,
password hashing, session-token tampering, and real database behaviour (ownership
scoping, duplicate detection, lead conversion, soft delete, transactions, cascades,
dashboard totals).

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Cannot find module 'node:sqlite'` | Use Node 22.5+ (`node -v`) |
| `no such table: User` | Run `npm run db:migrate` or `npm run db:reset` |
| "Incorrect email or password" | Use `password123` and the demo emails above |
| Stuck signed in with a bad account | Clear the `crm_session` cookie for localhost |
| Port 3000 already in use | `npm run dev -- -p 3001` |

## License

MIT — see [LICENSE](./LICENSE).
