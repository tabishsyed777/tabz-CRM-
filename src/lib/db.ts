/**
 * Database access layer.
 *
 * IMPORTANT: This is a hand-written data layer, not Prisma.
 * The blueprint specified Prisma + PostgreSQL, but Prisma's query engine binaries
 * cannot be downloaded in the build environment used here, and no PostgreSQL server
 * is available. To keep the CRM runnable with zero external services we use
 * SQLite via Node's built-in `node:sqlite` module (Node >= 22.5).
 *
 * `prisma/schema.prisma` is kept in the repo as the documented data model; the
 * authoritative DDL actually executed at runtime is `src/lib/sql.ts`.
 */
import fs from 'node:fs'
import { DatabaseSync, type StatementSync } from 'node:sqlite'
import path from 'node:path'

let _db: DatabaseSync | null = null

/** Resolve the SQLite file path from DATABASE_URL (file:./dev.db). */
export function dbFilePath(): string {
  // Default keeps the file inside prisma/ next to the schema and seed script.
  const raw = process.env.DATABASE_URL ?? 'file:./prisma/dev.db'
  const withoutScheme = raw.startsWith('file:') ? raw.slice('file:'.length) : raw
  // If a bare relative path is given, resolve it against the repo root.
  return path.isAbsolute(withoutScheme)
    ? withoutScheme
    : path.join(process.cwd(), withoutScheme.replace(/^\.\//, ''))
}

export function getDb(): DatabaseSync {
  if (_db) return _db
  const file = dbFilePath()
  const dir = path.dirname(file)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  _db = new DatabaseSync(file)
  _db.exec('PRAGMA journal_mode = WAL;')
  _db.exec('PRAGMA foreign_keys = ON;')
  _db.exec('PRAGMA busy_timeout = 5000;')
  return _db
}

/** Values accepted by the SQLite driver. `unknown` keeps call sites ergonomic. */
export type SqlValue = string | number | bigint | null | Uint8Array | boolean | undefined

function toParams(params: unknown[]): SqlValue[] {
  return params.map((v) => {
    if (v === undefined) return null
    if (typeof v === 'boolean') return v ? 1 : 0
    return v as SqlValue
  })
}

/**
 * node:sqlite returns objects with a null prototype. React refuses to pass
 * those from a Server Component to a Client Component, so every row is
 * normalised into a plain object here.
 */
function plain<T>(row: unknown): T {
  return { ...(row as Record<string, unknown>) } as T
}

export function all<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T[] {
  const stmt: StatementSync = getDb().prepare(sql)
  return (stmt.all(...toParams(params)) as unknown[]).map((r) => plain<T>(r))
}

export function get<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T | undefined {
  const stmt: StatementSync = getDb().prepare(sql)
  const row = stmt.get(...toParams(params))
  return row === undefined ? undefined : plain<T>(row)
}

export function run(sql: string, params: unknown[] = []): { changes: number; lastInsertRowid: number } {
  const stmt = getDb().prepare(sql)
  const res = stmt.run(...toParams(params))
  return { changes: Number(res.changes), lastInsertRowid: Number(res.lastInsertRowid) }
}

/** Run a function inside a transaction; rolls back on any throw. */
export function transaction<T>(fn: () => T): T {
  const db = getDb()
  db.exec('BEGIN IMMEDIATE')
  try {
    const out = fn()
    db.exec('COMMIT')
    return out
  } catch (err) {
    try {
      db.exec('ROLLBACK')
    } catch {
      /* rollback best effort */
    }
    throw err
  }
}

/** Test helper: close and forget the connection. */
export function closeDb(): void {
  if (_db) {
    _db.close()
    _db = null
  }
}
