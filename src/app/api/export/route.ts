import { NextResponse, type NextRequest } from 'next/server'
import { getSessionUser } from '@/lib/session'
import { visibleOwnerIds, audit, handleError } from '@/lib/guard'
import { all } from '@/lib/db'
import { csvRow } from '@/lib/validation'

export const dynamic = 'force-dynamic'

/** CSV export for leads and contacts. Scoped to what the user may read. */
export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser()
    if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

    const entity = request.nextUrl.searchParams.get('entityType') ?? 'leads'
    const owners = visibleOwnerIds(user)
    const scopeSql = owners
      ? owners.length
        ? ` AND ownerId IN (${owners.map(() => '?').join(',')})`
        : ' AND 1=0'
      : ''
    const params = owners ?? []

    let lines: string[] = []
    if (entity === 'leads') {
      const rows = all<Record<string, unknown>>(
        `SELECT firstName, lastName, email, phone, jobTitle, status, source, notes, createdAt
         FROM Lead WHERE deletedAt IS NULL${scopeSql} ORDER BY createdAt DESC`,
        params
      )
      lines = [
        csvRow(['firstName', 'lastName', 'email', 'phone', 'jobTitle', 'status', 'source', 'notes', 'createdAt']),
        ...rows.map((r) =>
          csvRow([r.firstName, r.lastName, r.email, r.phone, r.jobTitle, r.status, r.source, r.notes, r.createdAt])
        ),
      ]
    } else if (entity === 'contacts') {
      const rows = all<Record<string, unknown>>(
        `SELECT firstName, lastName, email, phone, jobTitle, createdAt
         FROM Contact WHERE deletedAt IS NULL${scopeSql} ORDER BY createdAt DESC`,
        params
      )
      lines = [
        csvRow(['firstName', 'lastName', 'email', 'phone', 'jobTitle', 'createdAt']),
        ...rows.map((r) => csvRow([r.firstName, r.lastName, r.email, r.phone, r.jobTitle, r.createdAt])),
      ]
    } else {
      return NextResponse.json({ error: 'Unknown entityType' }, { status: 400 })
    }

    audit(user, 'EXPORT', entity)
    return new NextResponse(lines.join('\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${entity}-${new Date().toISOString().slice(0, 10)}.csv"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    return handleError(err)
  }
}
