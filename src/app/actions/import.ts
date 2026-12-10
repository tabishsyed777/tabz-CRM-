'use server'

import { requireUser } from '@/lib/guard'
import { audit, visibleOwnerIds } from '@/lib/guard'
import { hasPermission } from '@/lib/permissions'
import { createLead, isDuplicateLeadEmail } from '@/lib/leads'
import { parseCsv } from '@/lib/validation'

export type ImportResult = {
  error?: string
  created?: number
  skipped?: number
  duplicates?: number
  problems?: { row: number; message: string }[]
}

const MAX_BYTES = 2 * 1024 * 1024 // 2 MB
const MAX_ROWS = 5000

export async function importLeadsAction(_prev: ImportResult, formData: FormData): Promise<ImportResult> {
  const user = await requireUser()
  if (!hasPermission(user.role, 'import')) {
    return { error: 'Your role does not have permission to import records.' }
  }

  const file = formData.get('file')
  if (!(file instanceof File) || file.size === 0) {
    return { error: 'Choose a CSV file to upload.' }
  }
  if (file.size > MAX_BYTES) {
    return { error: 'File is larger than 2 MB. Split it into smaller files.' }
  }
  const name = file.name.toLowerCase()
  if (!name.endsWith('.csv') && file.type !== 'text/csv' && file.type !== 'application/vnd.ms-excel') {
    return { error: 'Only .csv files are accepted.' }
  }

  const text = await file.text()
  const rows = parseCsv(text)
  if (rows.length < 2) return { error: 'The file has no data rows.' }
  if (rows.length - 1 > MAX_ROWS) return { error: `Too many rows (max ${MAX_ROWS}).` }

  const header = rows[0].map((h) => h.trim())
  const col = (row: string[], key: string) => {
    const idx = header.findIndex((h) => h.toLowerCase() === key.toLowerCase())
    return idx === -1 ? '' : (row[idx] ?? '').trim()
  }
  if (!header.some((h) => h.toLowerCase() === 'firstname')) {
    return { error: 'Missing required "firstName" column.' }
  }

  let created = 0
  let skipped = 0
  let duplicates = 0
  const problems: { row: number; message: string }[] = []

  const existing = new Set<string>()
  for (const lead of (await import('@/lib/db')).all<{ email: string | null }>(
    'SELECT email FROM Lead WHERE email IS NOT NULL AND deletedAt IS NULL'
  )) {
    if (lead.email) existing.add(lead.email.toLowerCase())
  }

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]
    const rowNo = i + 1
    const firstName = col(row, 'firstName')
    if (!firstName) {
      skipped++
      problems.push({ row: rowNo, message: 'Missing firstName' })
      continue
    }
    const email = col(row, 'email') || undefined
    if (email && (existing.has(email.toLowerCase()) || isDuplicateLeadEmail(email))) {
      duplicates++
      problems.push({ row: rowNo, message: `Duplicate email ${email}` })
      continue
    }
    try {
      createLead(
        {
          firstName,
          lastName: col(row, 'lastName') || undefined,
          email,
          phone: col(row, 'phone') || undefined,
          jobTitle: col(row, 'jobTitle') || undefined,
          companyName: col(row, 'companyName') || undefined,
          status: col(row, 'status') || 'NEW',
          source: col(row, 'source') || 'OTHER',
          notes: col(row, 'notes') || undefined,
        },
        user.id,
        user.id
      )
      if (email) existing.add(email.toLowerCase())
      created++
    } catch (err) {
      skipped++
      problems.push({ row: rowNo, message: (err as Error).message.slice(0, 120) })
    }
  }

  audit(user, 'IMPORT', 'Lead', null, { created, skipped, duplicates })
  void visibleOwnerIds(user)
  return { created, skipped, duplicates, problems: problems.slice(0, 50) }
}
