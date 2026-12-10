// @vitest-environment node
/**
 * Integration tests against a real (in-memory-ish, temp file) SQLite database.
 * These exercise the actual data layer, not mocks.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'crm-test-'))
process.env.DATABASE_URL = `file:${path.join(tmpDir, 'test.db')}`
process.env.NEXTAUTH_SECRET = 'test-secret'

const { closeDb, all, get, run } = await import('@/lib/db')
const { SCHEMA_STATEMENTS } = await import('@/lib/sql')
const { newId, nowIso, hashPassword } = await import('@/lib/crypto')
const { createLead, listLeads, convertLeadToContact, scoreLead, isDuplicateLeadEmail, softDeleteLead } =
  await import('@/lib/leads')
const { getStats } = await import('@/lib/dashboard')

function seedMinimal() {
  const ts = nowIso()
  for (const u of [
    ['usr_admin', 'admin@t.com', 'ADMIN', null],
    ['usr_mgr', 'mgr@t.com', 'MANAGER', 'usr_admin'],
    ['usr_rep1', 'r1@t.com', 'SALES_REP', 'usr_mgr'],
    ['usr_rep2', 'r2@t.com', 'SALES_REP', 'usr_mgr'],
  ]) {
    run(
      'INSERT INTO User (id,email,passwordHash,name,role,isActive,timezone,currency,managerId,createdAt,updatedAt) VALUES (?,?,?,?,?,1,\'UTC\',\'USD\',?,?,?)',
      [u[0], u[1], hashPassword('password123'), String(u[0]), u[2], u[3], ts, ts]
    )
  }
}

beforeAll(() => {
  const db = new (require('node:sqlite').DatabaseSync)(path.join(tmpDir, 'test.db'))
  for (const stmt of SCHEMA_STATEMENTS) db.exec(stmt)
  db.close()
  seedMinimal()
})

afterAll(() => {
  closeDb()
  fs.rmSync(tmpDir, { recursive: true, force: true })
})

describe('leads data layer', () => {
  it('creates a lead and records an activity', () => {
    const lead = createLead({ firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' }, 'usr_rep1')
    expect(lead.id).toBeTruthy()
    expect(lead.status).toBe('NEW')
    const acts = all<{ title: string }>('SELECT title FROM Activity WHERE leadId = ?', [lead.id])
    expect(acts.some((a) => a.title === 'Lead created')).toBe(true)
  })

  it('detects duplicate lead emails', () => {
    createLead({ firstName: 'Dup', email: 'dup@example.com' }, 'usr_rep1')
    expect(isDuplicateLeadEmail('dup@example.com')).toBe(true)
    expect(isDuplicateLeadEmail('DUP@example.com')).toBe(true)
    expect(isDuplicateLeadEmail('unique@example.com')).toBe(false)
  })

  it('scopes listing by owner (no cross-rep leakage)', () => {
    createLead({ firstName: 'Rep1Only', email: 'rep1@example.com' }, 'usr_rep1')
    createLead({ firstName: 'Rep2Only', email: 'rep2@example.com' }, 'usr_rep2')
    const rep1 = listLeads({ ownerIds: ['usr_rep1'], pageSize: 100 })
    expect(rep1.rows.every((r) => r.ownerId === 'usr_rep1')).toBe(true)
    expect(rep1.rows.some((r) => r.firstName === 'Rep2Only')).toBe(false)
  })

  it('search filters results', () => {
    const r = listLeads({ ownerIds: null, search: 'Lovelace', pageSize: 100 })
    expect(r.rows.length).toBeGreaterThan(0)
    expect(r.rows.every((x) => (x.lastName ?? '').includes('Lovelace') || (x.firstName ?? '').includes('Lovelace'))).toBe(true)
  })

  it('caps page size and paginates consistently', () => {
    const page1 = listLeads({ ownerIds: null, page: 1, pageSize: 2 })
    expect(page1.rows.length).toBeLessThanOrEqual(2)
    expect(page1.pageCount).toBeGreaterThanOrEqual(1)
  })

  it('soft deletes so the lead disappears from lists but keeps the row', () => {
    const lead = createLead({ firstName: 'ToDelete', email: 'del@example.com' }, 'usr_rep1')
    softDeleteLead(lead.id)
    const list = listLeads({ ownerIds: null, pageSize: 100 })
    expect(list.rows.some((r) => r.id === lead.id)).toBe(false)
    expect(all('SELECT id FROM Lead WHERE id = ?', [lead.id])).toHaveLength(1)
  })

  it('converts a lead to a contact exactly once (idempotent)', () => {
    const lead = createLead({ firstName: 'Convert', lastName: 'Me', email: 'conv@example.com' }, 'usr_rep1')
    const first = convertLeadToContact(lead.id, 'usr_rep1')
    const second = convertLeadToContact(lead.id, 'usr_rep1')
    expect(first.created).toBe(true)
    expect(second.created).toBe(false)
    expect(second.contactId).toBe(first.contactId)
    expect(all('SELECT id FROM Contact WHERE leadId = ?', [lead.id])).toHaveLength(1)
    const updated = get<{ status: string }>('SELECT status FROM Lead WHERE id = ?', [lead.id])
    expect(updated?.status).toBe('CONVERTED')
  })
})

describe('lead scoring', () => {
  it('rewards a referral with contact details', () => {
    const { score, reasons } = scoreLead({ email: 'a@b.co', phone: '1234567890', source: 'REFERRAL' })
    expect(score).toBeGreaterThan(40)
    expect(reasons.length).toBeGreaterThan(0)
  })
  it('scores limited data lower, and stays within 0-100', () => {
    const low = scoreLead({ source: 'COLD_OUTREACH' })
    const high = scoreLead({
      email: 'a@b.co',
      phone: '1',
      source: 'REFERRAL',
      jobTitle: 'CEO',
      companySize: 'enterprise',
      notes: 'x'.repeat(60),
    })
    expect(low.score).toBeLessThan(high.score)
    expect(high.score).toBeLessThanOrEqual(100)
    expect(low.score).toBeGreaterThanOrEqual(0)
  })
})

describe('dashboard totals match the underlying rows', () => {
  it('sums open pipeline value correctly', () => {
    const ts = nowIso()
    run('DELETE FROM Deal')
    run(
      'INSERT INTO Deal (id,title,value,currency,probability,stage,position,ownerId,createdAt,updatedAt) VALUES (?,?,?,?,?,?,0,?,?,?)',
      [newId(), 'A', 1000.5, 'USD', 10, 'QUALIFIED', 'usr_rep1', ts, ts]
    )
    run(
      'INSERT INTO Deal (id,title,value,currency,probability,stage,position,ownerId,createdAt,updatedAt) VALUES (?,?,?,?,?,?,0,?,?,?)',
      [newId(), 'B', 2000.25, 'USD', 10, 'PROPOSAL', 'usr_rep1', ts, ts]
    )
    // closed deal must be excluded from the open pipeline
    run(
      'INSERT INTO Deal (id,title,value,currency,probability,stage,position,ownerId,createdAt,updatedAt) VALUES (?,?,?,?,?,?,0,?,?,?)',
      [newId(), 'C', 99999, 'USD', 100, 'WON', 'usr_rep1', ts, ts]
    )
    const stats = getStats(['usr_rep1'])
    expect(stats.pipelineValue).toBe(3000.75)
    expect(stats.openDeals).toBe(2)
    expect(stats.wonValue).toBe(99999)
    expect(stats.wonCount).toBe(1)
  })

  it('rounds money to cents without float drift', () => {
    const ts = nowIso()
    run('DELETE FROM Deal')
    for (const v of [0.1, 0.2]) {
      run(
        'INSERT INTO Deal (id,title,value,currency,probability,stage,position,ownerId,createdAt,updatedAt) VALUES (?,?,?,?,?,?,0,?,?,?)',
        [newId(), 'x', v, 'USD', 10, 'NEW', 'usr_rep1', ts, ts]
      )
    }
    expect(getStats(['usr_rep1']).pipelineValue).toBe(0.3)
  })
})

describe('foreign keys and constraints', () => {
  it('enforces NOT NULL on required columns', () => {
    expect(() => run('INSERT INTO Lead (id, firstName, ownerId, createdAt, updatedAt) VALUES (?,?,?,?,?)', [newId(), null, 'usr_rep1', nowIso(), nowIso()])).toThrow()
  })

  it('rejects a lead for a non-existent owner (FK)', () => {
    expect(() =>
      run('INSERT INTO Lead (id, firstName, ownerId, createdAt, updatedAt) VALUES (?,?,?,?,?)', [
        newId(),
        'Orphan',
        'does-not-exist',
        nowIso(),
        nowIso(),
      ])
    ).toThrow()
  })

  it('enforces unique user email', () => {
    const ts = nowIso()
    expect(() =>
      run(
        'INSERT INTO User (id,email,passwordHash,name,role,isActive,timezone,currency,createdAt,updatedAt) VALUES (?,?,?,?,?,1,\'UTC\',\'USD\',?,?)',
        [newId(), 'admin@t.com', 'x', 'Dup', 'ADMIN', ts, ts]
      )
    ).toThrow()
  })

  it('cascades deal stage history when a deal row is hard-deleted', () => {
    const ts = nowIso()
    const dealId = newId()
    run(
      'INSERT INTO Deal (id,title,value,currency,probability,stage,position,ownerId,createdAt,updatedAt) VALUES (?,?,?,?,?,?,0,?,?,?)',
      [dealId, 'Cascade', 1, 'USD', 10, 'NEW', 'usr_rep1', ts, ts]
    )
    run('INSERT INTO DealStageChange (id,dealId,fromStage,toStage,changedAt) VALUES (?,?,?,?,?)', [
      newId(),
      dealId,
      'NEW',
      'QUALIFIED',
      ts,
    ])
    run('DELETE FROM Deal WHERE id = ?', [dealId])
    expect(all('SELECT id FROM DealStageChange WHERE dealId = ?', [dealId])).toHaveLength(0)
  })
})

describe('transactions', () => {
  it('rolls back all writes when an error is thrown', async () => {
    const { transaction } = await import('@/lib/db')
    const before = get<{ c: number }>('SELECT COUNT(*) c FROM Company')?.c ?? 0
    expect(() =>
      transaction(() => {
        run('INSERT INTO Company (id,name,createdAt,updatedAt) VALUES (?,?,?,?)', [newId(), 'Rollback Co', nowIso(), nowIso()])
        throw new Error('boom')
      })
    ).toThrow('boom')
    const after = get<{ c: number }>('SELECT COUNT(*) c FROM Company')?.c ?? 0
    expect(after).toBe(before)
  })
})
