#!/usr/bin/env tsx
/**
 * Creates the SQLite schema. Safe to run repeatedly.
 * Usage: npm run db:migrate          (create if missing)
 *        npm run db:reset            (drop everything, then seed)
 */
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { closeDb, dbFilePath, getDb } from '../lib/db'
import { SCHEMA_STATEMENTS } from '../lib/sql'

const force = process.argv.includes('--force')

// Make sure the directory for the database file exists (a fresh clone has no prisma/).
const dbDir = path.dirname(dbFilePath())
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true })
  console.log(`Created directory ${dbDir}`)
}

if (force) {
  const file = dbFilePath()
  try {
    const db = new DatabaseSync(file)
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
      .all() as { name: string }[]
    db.exec('PRAGMA foreign_keys = OFF;')
    for (const t of tables) db.exec(`DROP TABLE IF EXISTS "${t.name}";`)
    db.close()
    console.log(`Dropped ${tables.length} table(s) from ${file}`)
  } catch (err) {
    console.warn('reset warning:', (err as Error).message)
  }
}

const db = getDb()
for (const stmt of SCHEMA_STATEMENTS) {
  db.exec(stmt)
}
db.prepare('INSERT OR REPLACE INTO SchemaMeta (key, value) VALUES (?, ?)').run('version', '1')
closeDb()
console.log(`Schema ready at ${dbFilePath()}`)
