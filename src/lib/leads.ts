import { all, get, run, transaction } from './db'
import { newId, nowIso } from './crypto'

export type LeadRow = {
  id: string
  firstName: string
  lastName: string | null
  email: string | null
  phone: string | null
  jobTitle: string | null
  status: string
  source: string
  score: number | null
  scoreReasons: string | null
  notes: string | null
  tags: string | null
  ownerId: string
  companyId: string | null
  convertedContactId: string | null
  createdAt: string
  updatedAt: string
  deletedAt: string | null
  ownerName?: string
  companyName?: string | null
}

const SORTABLE: Record<string, string> = {
  createdAt: 'l.createdAt',
  updatedAt: 'l.updatedAt',
  firstName: 'l.firstName',
  lastName: 'l.lastName',
  status: 'l.status',
  source: 'l.source',
  score: 'l.score',
}

export type ListParams = {
  page?: number
  pageSize?: number
  search?: string
  status?: string
  source?: string
  ownerIds?: string[] | null
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  includeDeleted?: boolean
}

function whereClause(p: ListParams) {
  const clauses: string[] = []
  const params: (string | number)[] = []
  if (!p.includeDeleted) clauses.push('l.deletedAt IS NULL')
  if (p.status) {
    clauses.push('l.status = ?')
    params.push(p.status)
  }
  if (p.source) {
    clauses.push('l.source = ?')
    params.push(p.source)
  }
  if (p.ownerIds) {
    if (p.ownerIds.length === 0) clauses.push('1 = 0')
    else {
      clauses.push(`l.ownerId IN (${p.ownerIds.map(() => '?').join(',')})`)
      params.push(...p.ownerIds)
    }
  }
  if (p.search) {
    clauses.push(
      `(l.firstName LIKE ? OR l.lastName LIKE ? OR l.email LIKE ? OR l.phone LIKE ? OR l.notes LIKE ?)`
    )
    const like = `%${p.search}%`
    params.push(like, like, like, like, like)
  }
  return { sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params }
}

export function listLeads(p: ListParams) {
  const { sql: where, params } = whereClause(p)
  const page = p.page ?? 1
  const pageSize = p.pageSize ?? 20
  const sortCol = SORTABLE[p.sortBy ?? 'createdAt'] ?? SORTABLE.createdAt
  const dir = p.sortDir === 'asc' ? 'ASC' : 'DESC'

  const total =
    get<{ c: number }>(`SELECT COUNT(*) as c FROM Lead l ${where}`, params)?.c ?? 0

  const rows = all<LeadRow>(
    `SELECT l.*, u.name AS ownerName, c.name AS companyName
     FROM Lead l
     LEFT JOIN User u ON u.id = l.ownerId
     LEFT JOIN Company c ON c.id = l.companyId
     ${where}
     ORDER BY ${sortCol} ${dir}
     LIMIT ? OFFSET ?`,
    [...params, pageSize, (page - 1) * pageSize]
  )
  return { rows, total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) }
}

export function getLead(id: string): LeadRow | undefined {
  return get<LeadRow>(
    `SELECT l.*, u.name AS ownerName, c.name AS companyName
     FROM Lead l LEFT JOIN User u ON u.id = l.ownerId
     LEFT JOIN Company c ON c.id = l.companyId
     WHERE l.id = ?`,
    [id]
  )
}

/** Find or create a company by name, used by lead/contact create. */
export function resolveCompany(companyId?: string, companyName?: string): string | null {
  if (companyId) {
    const exists = get<{ id: string }>('SELECT id FROM Company WHERE id = ? AND deletedAt IS NULL', [companyId])
    if (exists) return exists.id
  }
  if (companyName?.trim()) {
    const name = companyName.trim()
    const found = get<{ id: string }>('SELECT id FROM Company WHERE lower(name) = lower(?) AND deletedAt IS NULL', [name])
    if (found) return found.id
    const id = newId()
    const ts = nowIso()
    run('INSERT INTO Company (id, name, createdAt, updatedAt) VALUES (?, ?, ?, ?)', [id, name, ts, ts])
    return id
  }
  return null
}

export function isDuplicateLeadEmail(email: string | undefined | null, excludeId?: string): boolean {
  if (!email) return false
  const row = get<{ id: string }>(
    'SELECT id FROM Lead WHERE lower(email) = lower(?) AND deletedAt IS NULL AND id != ?',
    [email, excludeId ?? '']
  )
  return Boolean(row)
}

export type LeadInput = {
  firstName: string
  lastName?: string
  email?: string
  phone?: string
  jobTitle?: string
  status?: string
  source?: string
  notes?: string
  tags?: string[]
  companyId?: string
  companyName?: string
}

export function createLead(input: LeadInput, ownerId: string, createdById?: string): LeadRow {
  const id = newId()
  const ts = nowIso()
  transaction(() => {
    const companyId = resolveCompany(input.companyId, input.companyName)
    run(
      `INSERT INTO Lead (id, firstName, lastName, email, phone, jobTitle, status, source, notes, tags, ownerId, companyId, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.firstName,
        input.lastName ?? null,
        input.email ?? null,
        input.phone ?? null,
        input.jobTitle ?? null,
        input.status ?? 'NEW',
        input.source ?? 'OTHER',
        input.notes ?? null,
        input.tags ? JSON.stringify(input.tags) : null,
        ownerId,
        companyId,
        ts,
        ts,
      ]
    )
    run(
      `INSERT INTO Activity (id, type, title, userId, leadId, createdAt) VALUES (?, 'SYSTEM', ?, ?, ?, ?)`,
      [newId(), 'Lead created', createdById ?? ownerId, id, ts]
    )
  })
  return getLead(id)!
}

export function updateLead(
  id: string,
  input: Partial<LeadInput> & { score?: number | null; scoreReasons?: string | null },
  actorId: string
): LeadRow {
  const current = getLead(id)
  if (!current) throw new Error('Lead not found')
  const ts = nowIso()
  const companyId =
    input.companyId !== undefined || input.companyName !== undefined
      ? resolveCompany(input.companyId, input.companyName)
      : current.companyId

  run(
    `UPDATE Lead SET firstName = ?, lastName = ?, email = ?, phone = ?, jobTitle = ?, status = ?, source = ?,
       notes = ?, tags = ?, companyId = ?, score = ?, scoreReasons = ?, updatedAt = ? WHERE id = ?`,
    [
      input.firstName ?? current.firstName,
      input.lastName ?? current.lastName,
      input.email !== undefined ? input.email ?? null : current.email,
      input.phone ?? current.phone,
      input.jobTitle ?? current.jobTitle,
      input.status ?? current.status,
      input.source ?? current.source,
      input.notes ?? current.notes,
      input.tags !== undefined ? JSON.stringify(input.tags) : current.tags,
      companyId,
      input.score !== undefined ? input.score : current.score,
      input.scoreReasons !== undefined ? input.scoreReasons : current.scoreReasons,
      ts,
      id,
    ]
  )
  if (input.status && input.status !== current.status) {
    run(`INSERT INTO Activity (id, type, title, userId, leadId, createdAt) VALUES (?, 'SYSTEM', ?, ?, ?, ?)`, [
      newId(),
      `Status changed from ${current.status} to ${input.status}`,
      actorId,
      id,
      ts,
    ])
  }
  return getLead(id)!
}

export function softDeleteLead(id: string): void {
  run('UPDATE Lead SET deletedAt = ?, updatedAt = ? WHERE id = ?', [nowIso(), nowIso(), id])
}

export function restoreLead(id: string): void {
  run('UPDATE Lead SET deletedAt = NULL, updatedAt = ? WHERE id = ?', [nowIso(), id])
}

/**
 * Convert a lead into a contact. Idempotent: converting twice returns the
 * existing contact rather than creating a duplicate.
 */
export function convertLeadToContact(id: string, actorId: string): { contactId: string; created: boolean } {
  const lead = getLead(id)
  if (!lead) throw new Error('Lead not found')
  if (lead.convertedContactId) {
    const existing = get<{ id: string }>('SELECT id FROM Contact WHERE id = ?', [lead.convertedContactId])
    if (existing) return { contactId: existing.id, created: false }
  }
  const contactId = newId()
  const ts = nowIso()
  transaction(() => {
    run(
      `INSERT INTO Contact (id, firstName, lastName, email, phone, jobTitle, notes, tags, ownerId, companyId, leadId, isPrimary, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [
        contactId,
        lead.firstName,
        lead.lastName,
        lead.email,
        lead.phone,
        lead.jobTitle,
        lead.notes,
        lead.tags,
        lead.ownerId,
        lead.companyId,
        lead.id,
        ts,
        ts,
      ]
    )
    run(`UPDATE Lead SET convertedContactId = ?, convertedAt = ?, status = 'CONVERTED', updatedAt = ? WHERE id = ?`, [
      contactId,
      ts,
      ts,
      id,
    ])
    run(`INSERT INTO Activity (id, type, title, userId, leadId, createdAt) VALUES (?, 'SYSTEM', ?, ?, ?, ?)`, [
      newId(),
      'Lead converted to contact',
      actorId,
      id,
      ts,
    ])
  })
  return { contactId, created: true }
}

// ---------------------------------------------------------------------------
// Lead scoring (deterministic, no external AI)
// ---------------------------------------------------------------------------

export function scoreLead(lead: {
  email?: string | null
  phone?: string | null
  source?: string | null
  jobTitle?: string | null
  companySize?: string | null
  notes?: string | null
}): { score: number; reasons: string[] } {
  let score = 20
  const reasons: string[] = []
  if (lead.email) {
    score += 10
    reasons.push('Has an email address')
  }
  if (lead.phone) {
    score += 15
    reasons.push('Has a phone number')
  }
  const sourcePoints: Record<string, number> = {
    REFERRAL: 25,
    WEBSITE: 15,
    EVENT: 10,
    META_ADS: 8,
    COLD_OUTREACH: 5,
    OTHER: 0,
  }
  const srcPts = sourcePoints[lead.source ?? 'OTHER'] ?? 0
  if (srcPts) {
    score += srcPts
    reasons.push(`Source ${lead.source?.toLowerCase().replace(/_/g, ' ')} is high intent`)
  }
  const size = (lead.companySize ?? '').toLowerCase()
  if (/(enterprise|1000\+|500\+)/.test(size)) {
    score += 15
    reasons.push('Large company')
  } else if (/(mid|100\+)/.test(size)) {
    score += 8
    reasons.push('Mid-size company')
  }
  if (/(ceo|cto|cfo|founder|owner|vp|head|director)/i.test(lead.jobTitle ?? '')) {
    score += 10
    reasons.push('Decision-maker title')
  }
  if ((lead.notes ?? '').length > 40) {
    score += 5
    reasons.push('Detailed notes provided')
  }
  score = Math.max(0, Math.min(100, score))
  if (!reasons.length) reasons.push('Limited information available')
  return { score, reasons }
}
