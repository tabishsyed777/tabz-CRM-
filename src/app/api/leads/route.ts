import { type NextRequest } from 'next/server'
import { getSessionUser } from '@/lib/session'
import { json, handleError, visibleOwnerIds, audit } from '@/lib/guard'
import { listLeads, createLead } from '@/lib/leads'
import { leadCreateSchema, paginationSchema } from '@/lib/validation'

export const dynamic = 'force-dynamic'

/** Read-only JSON list of leads scoped to the signed-in user. */
export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser()
    if (!user) return json({ error: 'Not signed in' }, 401)
    const sp = request.nextUrl.searchParams
    const parsed = paginationSchema.safeParse({
      page: sp.get('page') ?? 1,
      pageSize: sp.get('pageSize') ?? 20,
      search: sp.get('search') ?? undefined,
      sortBy: sp.get('sortBy') ?? undefined,
      sortDir: sp.get('sortDir') ?? 'desc',
    })
    if (!parsed.success) return json({ error: 'Invalid query parameters' }, 400)
    const result = listLeads({
      ...parsed.data,
      status: sp.get('status') ?? undefined,
      source: sp.get('source') ?? undefined,
      ownerIds: visibleOwnerIds(user),
    })
    return json({
      data: result.rows,
      pagination: { page: result.page, pageSize: result.pageSize, total: result.total, pageCount: result.pageCount },
    })
  } catch (err) {
    return handleError(err)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser()
    if (!user) return json({ error: 'Not signed in' }, 401)
    const body = await request.json().catch(() => null)
    if (!body) return json({ error: 'Invalid JSON body' }, 400)
    const parsed = leadCreateSchema.safeParse(body)
    if (!parsed.success) {
      return json(
        { error: 'Validation failed', fieldErrors: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })) },
        400
      )
    }
    const lead = createLead(parsed.data, user.id, user.id)
    audit(user, 'CREATE', 'Lead', lead.id, { via: 'api' })
    return json({ data: lead }, 201)
  } catch (err) {
    return handleError(err)
  }
}
